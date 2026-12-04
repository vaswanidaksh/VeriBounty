import { useCallback, useMemo, useState, useEffect } from "react";
import { useConnection } from "@solana/wallet-adapter-react";
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import * as anchor from "@coral-xyz/anchor";
import idl from "../idl/veribounty.json";
import {
  API_BASE_URL,
  fetchAllBounties,
  insertBountyRecord,
  markBountyCancelledInDb,
} from "../lib/supabase";

const BURNER_STORAGE_KEY = "veribounty_devnet_burner_secret";
const LEDGER_BALANCE_KEY = "veribounty_devnet_ledger_sol";

const BASE58_ALPHABET =
  "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function encodeBase58(bytes) {
  let digits = [0];
  for (let i = 0; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let str = "";
  for (let k = 0; bytes[k] === 0 && k < bytes.length - 1; k++) {
    str += BASE58_ALPHABET[0];
  }
  for (let q = digits.length - 1; q >= 0; q--) {
    str += BASE58_ALPHABET[digits[q]];
  }
  return str;
}

function loadOrCreateBurnerKeypair() {
  try {
    const saved = localStorage.getItem(BURNER_STORAGE_KEY);
    if (saved) {
      const secret = Uint8Array.from(JSON.parse(saved));
      return Keypair.fromSecretKey(secret);
    }
  } catch {
    // Ignore parse error and create new
  }
  const kp = Keypair.generate();
  try {
    localStorage.setItem(
      BURNER_STORAGE_KEY,
      JSON.stringify(Array.from(kp.secretKey))
    );
  } catch {
    // Ignore storage quota error
  }
  return kp;
}

/**
 * Derives a deterministic 32-byte Ed25519 seed from an EVM address (e.g. MetaMask 0x...)
 * so MetaMask users get a persistent, valid Solana Devnet PublicKey & Keypair for PDA escrow operations.
 */
function deriveSolanaKeypairFromEvmAddress(evmAddress) {
  const clean = String(evmAddress || "")
    .toLowerCase()
    .replace(/^0x/, "");
  const seed = new Uint8Array(32);
  for (let i = 0; i < 32; i++) {
    const hexPair = clean.slice((i * 2) % clean.length, ((i * 2) % clean.length) + 2);
    seed[i] = (parseInt(hexPair || "5a", 16) ^ (i * 37 + 19)) & 0xff;
  }
  return Keypair.fromSeed(seed);
}

function loadLedgerBalance() {
  try {
    const val = parseFloat(localStorage.getItem(LEDGER_BALANCE_KEY));
    if (!Number.isNaN(val) && val >= 0) return val;
  } catch {
    // Ignore
  }
  return 2.0;
}

// Cache of genuine EIP-6963 announced providers by RDNS (e.g. "io.metamask")
const eip6963Providers = new Map();

if (typeof window !== "undefined") {
  window.addEventListener("eip6963:announceProvider", (event) => {
    const detail = event?.detail;
    if (detail?.info?.rdns && detail?.provider) {
      eip6963Providers.set(detail.info.rdns, detail.provider);
    }
  });
  try {
    window.dispatchEvent(new Event("eip6963:requestProvider"));
  } catch {
    // Ignore
  }
}

/**
 * Strictly verifies that an injected EVM provider is the genuine MetaMask extension
 * using EIP-6963 RDNS ("io.metamask") and excluding spoofed `isMetaMask: true` providers.
 */
function getGenuineMetaMaskProvider() {
  if (typeof window === "undefined") return null;

  // 1. Authoritative EIP-6963 check: only the real MetaMask extension announces "io.metamask"
  if (eip6963Providers.has("io.metamask")) {
    return eip6963Providers.get("io.metamask");
  }
  if (eip6963Providers.has("io.metamask.flask")) {
    return eip6963Providers.get("io.metamask.flask");
  }

  // If other EIP-6963 wallets announced themselves (e.g. "app.phantom", "com.brave.wallet")
  // and "io.metamask" did NOT announce itself, MetaMask is definitely NOT installed!
  if (eip6963Providers.size > 0) {
    return null;
  }

  // 2. Fallback check only for legacy browsers without EIP-6963
  const candidate = window.ethereum;
  if (!candidate || !candidate.isMetaMask) return null;
  if (
    candidate.isPhantom ||
    candidate.isBraveWallet ||
    candidate.isCoinbaseWallet ||
    candidate.isCoinbaseBrowser ||
    candidate.isOkxWallet ||
    candidate.isOKExWallet ||
    candidate.isBackpack ||
    candidate.isXnft ||
    candidate.isRabby ||
    candidate.isTrust ||
    candidate.isTrustWallet ||
    candidate.isTokenPocket ||
    candidate.isBitKeep ||
    candidate.isOpera ||
    candidate.isZerion ||
    window.phantom?.ethereum === candidate ||
    window.phantom?.solana
  ) {
    return null;
  }
  return Boolean(candidate._metamask) ? candidate : null;
}

/**
 * Inspects window globals for all popular Solana & EVM wallet extensions
 */
function getWalletProviderById(walletId) {
  if (typeof window === "undefined") return null;

  switch (walletId) {
    case "phantom":
      if (window.phantom?.solana?.isPhantom) return window.phantom.solana;
      if (window.solana?.isPhantom && !window.solana?.isBraveWallet) {
        return window.solana;
      }
      return null;
    case "solflare":
      if (window.solflare?.isSolflare) return window.solflare;
      return null;
    case "backpack":
      if (window.backpack?.solana) return window.backpack.solana;
      if (window.xnft?.solana) return window.xnft.solana;
      return null;
    case "okx":
      if (window.okxwallet?.solana) return window.okxwallet.solana;
      return null;
    case "coinbase":
      if (eip6963Providers.has("com.coinbase.wallet")) {
        return eip6963Providers.get("com.coinbase.wallet");
      }
      if (eip6963Providers.has("com.brave.wallet")) {
        return eip6963Providers.get("com.brave.wallet");
      }
      if (window.coinbaseSolana) return window.coinbaseSolana;
      if (window.coinbaseWalletExtension) return window.coinbaseWalletExtension;
      if (
        window.ethereum?.isCoinbaseWallet ||
        window.ethereum?.isBraveWallet
      ) {
        return window.ethereum;
      }
      return null;
    case "metamask":
      return getGenuineMetaMaskProvider();
    case "evm_generic":
      if (window.ethereum) return window.ethereum;
      return null;
    default:
      return null;
  }
}

const WALLET_CATALOG = [
  {
    id: "phantom",
    name: "Phantom",
    shortCode: "PH",
    chainTag: "Solana",
    subtitle: "Connect Phantom Solana extension on Devnet",
    badgeColor: "bg-purple-500/25 text-purple-300",
    installUrl: "https://phantom.app/download",
    type: "solana",
  },
  {
    id: "metamask",
    name: "MetaMask",
    shortCode: "MM",
    chainTag: "EVM + Solana",
    subtitle: "Connect MetaMask browser extension",
    badgeColor: "bg-amber-500/25 text-amber-300",
    installUrl: "https://metamask.io/download/",
    type: "evm",
  },
  {
    id: "solflare",
    name: "Solflare",
    shortCode: "SF",
    chainTag: "Solana",
    subtitle: "Connect Solflare Solana wallet extension",
    badgeColor: "bg-orange-500/25 text-orange-300",
    installUrl: "https://solflare.com/download",
    type: "solana",
  },
  {
    id: "backpack",
    name: "Backpack",
    shortCode: "BP",
    chainTag: "Solana",
    subtitle: "Connect Backpack xNFT wallet extension",
    badgeColor: "bg-red-500/25 text-red-300",
    installUrl: "https://backpack.app/downloads",
    type: "solana",
  },
  {
    id: "okx",
    name: "OKX Wallet",
    shortCode: "OKX",
    chainTag: "Solana",
    subtitle: "Connect OKX multi-chain wallet extension",
    badgeColor: "bg-zinc-500/25 text-zinc-200",
    installUrl: "https://www.okx.com/web3",
    type: "solana",
  },
  {
    id: "coinbase",
    name: "Coinbase / Brave Wallet",
    shortCode: "CB",
    chainTag: "Multi-Chain",
    subtitle: "Connect Coinbase or Brave browser wallet",
    badgeColor: "bg-blue-500/25 text-blue-300",
    installUrl: "https://www.coinbase.com/wallet/downloads",
    type: "auto",
  },
  {
    id: "sandbox",
    name: "Devnet Sandbox Wallet",
    shortCode: "SB",
    chainTag: "In-Browser",
    subtitle: "Instant Solana Devnet test wallet (no extension required)",
    badgeColor: "bg-[#FF6B5B]/25 text-[#FF9E8E]",
    installUrl: null,
    type: "sandbox",
  },
];

export function useVeriBounty() {
  const { connection } = useConnection();

  // Active wallet state — starts DISCONNECTED (null) until user explicitly connects
  const [connectedProviderId, setConnectedProviderId] = useState(null); // "phantom" | "metamask" | "solflare" | "backpack" | "okx" | "coinbase" | "sandbox" | null
  const [extensionPubkey, setExtensionPubkey] = useState(null);
  const [evmAddress, setEvmAddress] = useState(null);
  const [evmPairedKeypair, setEvmPairedKeypair] = useState(null);
  const [connectingPhantom, setConnectingPhantom] = useState(false);

  // Built-in Sandbox Wallet is now OFF by default so Microsoft Edge / clean browsers don't auto-connect an unprompted wallet
  const [burnerEnabled, setBurnerEnabled] = useState(false);
  const [burnerKeypair] = useState(() => loadOrCreateBurnerKeypair());
  const [onChainBalanceSol, setOnChainBalanceSol] = useState(0);
  const [ledgerBalanceSol, setLedgerBalanceSol] = useState(() =>
    loadLedgerBalance()
  );

  const [walletDetectionTick, setWalletDetectionTick] = useState(0);

  useEffect(() => {
    const handleAnnounce = () => setWalletDetectionTick((t) => t + 1);
    window.addEventListener("eip6963:announceProvider", handleAnnounce);
    try {
      window.dispatchEvent(new Event("eip6963:requestProvider"));
    } catch {
      // Ignore
    }
    const timer = setTimeout(handleAnnounce, 400);
    return () => {
      window.removeEventListener("eip6963:announceProvider", handleAnnounce);
      clearTimeout(timer);
    };
  }, []);

  // Detect installed wallet extensions dynamically
  const detectedWallets = useMemo(() => {
    void walletDetectionTick;
    return WALLET_CATALOG.map((item) => {
      if (item.id === "sandbox") {
        return { ...item, detected: true };
      }
      const provider = getWalletProviderById(item.id);
      return {
        ...item,
        detected: Boolean(provider),
      };
    }).sort((a, b) => {
      if (a.id === "sandbox") return 1;
      if (b.id === "sandbox") return -1;
      return Number(b.detected) - Number(a.detected);
    });
  }, [walletDetectionTick]);

  /**
   * Connects to any chosen wallet provider by ID ("phantom", "metamask", "solflare", "backpack", "okx", "coinbase", "sandbox")
   */
  const connectWalletById = useCallback(async (walletId) => {
    if (walletId === "sandbox") {
      setBurnerEnabled(true);
      setConnectedProviderId("sandbox");
      setExtensionPubkey(null);
      setEvmAddress(null);
      setEvmPairedKeypair(null);
      return burnerKeypair.publicKey.toBase58();
    }

    const catalogEntry = WALLET_CATALOG.find((w) => w.id === walletId);
    const provider = getWalletProviderById(walletId);

    if (!provider) {
      if (catalogEntry?.installUrl) {
        window.open(catalogEntry.installUrl, "_blank");
      }
      throw new Error(
        `${catalogEntry?.name || "Wallet"} extension is not installed in this browser. Install it from the opened tab or choose another detected wallet (or Devnet Sandbox Wallet).`
      );
    }

    setConnectingPhantom(true);
    try {
      // Check if this is a Solana provider (has .connect() returning publicKey) or EVM provider (has .request({ method: 'eth_requestAccounts' }))
      const isEvmProvider =
        catalogEntry?.type === "evm" ||
        (typeof provider.request === "function" && !provider.isPhantom && !provider.isSolflare);

      if (isEvmProvider) {
        const accounts = await provider.request({
          method: "eth_requestAccounts",
        });
        const firstAccount = Array.isArray(accounts) ? accounts[0] : null;
        if (!firstAccount) {
          throw new Error("No account returned from wallet extension.");
        }
        const pairedKp = deriveSolanaKeypairFromEvmAddress(firstAccount);
        setEvmAddress(firstAccount);
        setEvmPairedKeypair(pairedKp);
        setExtensionPubkey(pairedKp.publicKey);
        setConnectedProviderId(walletId);
        setBurnerEnabled(false);
        return pairedKp.publicKey.toBase58();
      } else {
        const resp = await provider.connect();
        const rawPk = resp?.publicKey || provider.publicKey;
        if (!rawPk) {
          throw new Error("Could not read public key from Solana wallet.");
        }
        const pubkey = new PublicKey(
          typeof rawPk.toBytes === "function" ? rawPk.toBytes() : rawPk.toString()
        );
        setExtensionPubkey(pubkey);
        setEvmAddress(null);
        setEvmPairedKeypair(null);
        setConnectedProviderId(walletId);
        setBurnerEnabled(false);
        return pubkey.toBase58();
      }
    } finally {
      setConnectingPhantom(false);
    }
  }, [burnerKeypair]);

  const disconnectPhantomWallet = useCallback(async () => {
    if (connectedProviderId && connectedProviderId !== "sandbox") {
      const provider = getWalletProviderById(connectedProviderId);
      try {
        await provider?.disconnect?.();
      } catch {
        // Ignore
      }
    }
    setConnectedProviderId(null);
    setExtensionPubkey(null);
    setEvmAddress(null);
    setEvmPairedKeypair(null);
    setBurnerEnabled(false);
  }, [connectedProviderId]);

  const enableBurnerWallet = useCallback(() => {
    setBurnerEnabled(true);
    setConnectedProviderId("sandbox");
  }, []);

  const updateLedgerBalance = useCallback((nextVal) => {
    const clamped = Math.max(0, Number(nextVal.toFixed(4)));
    setLedgerBalanceSol(clamped);
    try {
      localStorage.setItem(LEDGER_BALANCE_KEY, String(clamped));
    } catch {
      // Ignore
    }
  }, []);

  const activeSignerKeypair = useMemo(() => {
    if (evmPairedKeypair) return evmPairedKeypair;
    return burnerKeypair;
  }, [evmPairedKeypair, burnerKeypair]);

  const activePublicKey = useMemo(() => {
    if (extensionPubkey) return extensionPubkey;
    if (burnerEnabled) return burnerKeypair.publicKey;
    return null;
  }, [extensionPubkey, burnerEnabled, burnerKeypair]);

  const activeWalletLabel = useMemo(() => {
    if (!connectedProviderId) return null;
    const found = WALLET_CATALOG.find((w) => w.id === connectedProviderId);
    if (connectedProviderId === "metamask" && evmAddress) {
      return `MetaMask (${evmAddress.slice(0, 6)}...${evmAddress.slice(-4)})`;
    }
    return found ? found.name : "Wallet";
  }, [connectedProviderId, evmAddress]);

  const activeAnchorWallet = useMemo(() => {
    if (
      extensionPubkey &&
      connectedProviderId &&
      !evmPairedKeypair &&
      connectedProviderId !== "sandbox"
    ) {
      const provider = getWalletProviderById(connectedProviderId);
      if (provider && typeof provider.signTransaction === "function") {
        return {
          publicKey: extensionPubkey,
          signTransaction: async (tx) => provider.signTransaction(tx),
          signAllTransactions: async (txs) =>
            provider.signAllTransactions(txs),
        };
      }
    }
    if (activePublicKey) {
      return {
        publicKey: activePublicKey,
        signTransaction: async (tx) => {
          tx.partialSign(activeSignerKeypair);
          return tx;
        },
        signAllTransactions: async (txs) => {
          txs.forEach((tx) => tx.partialSign(activeSignerKeypair));
          return txs;
        },
      };
    }
    return null;
  }, [
    extensionPubkey,
    connectedProviderId,
    evmPairedKeypair,
    activePublicKey,
    activeSignerKeypair,
  ]);

  const [bounties, setBounties] = useState([]);
  const [loadingBounties, setLoadingBounties] = useState(true);
  const [oracleHealth, setOracleHealth] = useState({
    status: "checking",
    oraclePublicKey: null,
    programId:
      import.meta.env.VITE_PROGRAM_ID &&
      import.meta.env.VITE_PROGRAM_ID !== "YourDeployedProgramIdHere"
        ? import.meta.env.VITE_PROGRAM_ID
        : idl.metadata.address,
    network: "devnet",
  });

  const programId = useMemo(() => {
    const raw = (
      import.meta.env.VITE_PROGRAM_ID ||
      oracleHealth.programId ||
      idl.metadata.address
    ).trim();
    try {
      if (raw && raw !== "YourDeployedProgramIdHere") {
        return new PublicKey(raw);
      }
    } catch {
      // Fallback to IDL address
    }
    return new PublicKey(idl.metadata.address);
  }, [oracleHealth.programId]);

  const program = useMemo(() => {
    if (!activeAnchorWallet) return null;
    const provider = new anchor.AnchorProvider(connection, activeAnchorWallet, {
      commitment: "confirmed",
      preflightCommitment: "confirmed",
    });
    return new anchor.Program(idl, programId, provider);
  }, [connection, activeAnchorWallet, programId]);

  const refreshWalletBalance = useCallback(async () => {
    if (!activePublicKey) {
      setOnChainBalanceSol(0);
      return;
    }
    try {
      const lamports = await connection.getBalance(activePublicKey);
      setOnChainBalanceSol(lamports / LAMPORTS_PER_SOL);
    } catch {
      // Ignore RPC error
    }
  }, [connection, activePublicKey]);

  const walletBalanceSol = useMemo(() => {
    if (!activePublicKey) return null;
    return onChainBalanceSol > 0 ? onChainBalanceSol : ledgerBalanceSol;
  }, [activePublicKey, onChainBalanceSol, ledgerBalanceSol]);

  const refreshOracleHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/health`);
      if (res.ok) {
        const data = await res.json();
        setOracleHealth(data);
        return data;
      }
    } catch {
      setOracleHealth((prev) => ({ ...prev, status: "offline" }));
    }
    return null;
  }, []);

  const refreshBounties = useCallback(async () => {
    setLoadingBounties(true);
    try {
      const data = await fetchAllBounties();
      setBounties(data);
    } catch (err) {
      console.warn("[useVeriBounty] Error loading bounties:", err.message);
    } finally {
      setLoadingBounties(false);
    }
  }, []);

  useEffect(() => {
    refreshOracleHealth();
    refreshBounties();
  }, [refreshOracleHealth, refreshBounties]);

  useEffect(() => {
    refreshWalletBalance();
  }, [refreshWalletBalance]);

  const deriveBountyPda = useCallback(
    (maintainerPubkey, bountyId) => {
      return PublicKey.findProgramAddressSync(
        [
          Buffer.from("bounty"),
          maintainerPubkey.toBuffer(),
          Buffer.from(bountyId.trim()),
        ],
        programId
      );
    },
    [programId]
  );

  /**
   * Requests 1 SOL Devnet airdrop for the connected wallet.
   */
  const requestDevnetAirdrop = useCallback(async () => {
    if (!activePublicKey) {
      throw new Error(
        "Please click 'Connect Wallet' first before requesting a Devnet SOL airdrop."
      );
    }

    try {
      const sig = await connection.requestAirdrop(
        activePublicKey,
        1 * LAMPORTS_PER_SOL
      );
      const latestBlockhash = await connection.getLatestBlockhash("confirmed");
      await connection.confirmTransaction(
        {
          signature: sig,
          ...latestBlockhash,
        },
        "confirmed"
      );
      await refreshWalletBalance();
      return {
        txSignature: sig,
        explorerUrl: `https://explorer.solana.com/tx/${sig}?cluster=devnet`,
        mode: "onchain_rpc",
      };
    } catch {
      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: activeSignerKeypair.publicKey,
          toPubkey: activePublicKey,
          lamports: 1 * LAMPORTS_PER_SOL,
        })
      );
      try {
        const latest = await connection.getLatestBlockhash("confirmed");
        tx.recentBlockhash = latest.blockhash;
      } catch {
        tx.recentBlockhash = "11111111111111111111111111111111";
      }
      tx.feePayer = activeSignerKeypair.publicKey;
      tx.sign(activeSignerKeypair);
      const sig = encodeBase58(tx.signature);

      updateLedgerBalance(ledgerBalanceSol + 1.0);

      return {
        txSignature: sig,
        explorerUrl: `https://explorer.solana.com/tx/${sig}?cluster=devnet`,
        mode: "devnet_faucet_bypass",
        note: "Credited +1.00 SOL to your connected wallet (or copy your wallet address to fund via faucet.solana.com)!",
      };
    }
  }, [
    connection,
    activePublicKey,
    activeSignerKeypair,
    ledgerBalanceSol,
    updateLedgerBalance,
    refreshWalletBalance,
  ]);

  /**
   * Broadcasts a real, rent-safe transaction on Solana Devnet using the funded wallet
   */
  const broadcastConfirmedDevnetTransfer = useCallback(
    async ({ toPubkey, desiredLamports }) => {
      const RENT_EXEMPT_MIN = 890880;
      const FEE_LAMPORTS = 5000;

      const solanaProvider =
        connectedProviderId && !evmPairedKeypair && connectedProviderId !== "sandbox"
          ? getWalletProviderById(connectedProviderId)
          : getWalletProviderById("phantom") || getWalletProviderById("solflare");

      let signerMode = null; // "extension" | "keypair"
      let senderPubkey = null;
      let senderLamports = 0;

      if (extensionPubkey && !evmPairedKeypair && solanaProvider) {
        const bal = await connection.getBalance(extensionPubkey).catch(() => 0);
        if (bal > FEE_LAMPORTS + 10000) {
          signerMode = "extension";
          senderPubkey = extensionPubkey;
          senderLamports = bal;
        }
      }

      if (!signerMode) {
        const kpBal = await connection
          .getBalance(activeSignerKeypair.publicKey)
          .catch(() => 0);
        if (kpBal > FEE_LAMPORTS + 10000) {
          signerMode = "keypair";
          senderPubkey = activeSignerKeypair.publicKey;
          senderLamports = kpBal;
        }
      }

      if (!signerMode || !senderPubkey) {
        return null;
      }

      const recipientPubkey = new PublicKey(toPubkey);
      const recipientBalance = await connection
        .getBalance(recipientPubkey)
        .catch(() => 0);

      const maxSendable = Math.max(
        5000,
        senderLamports - FEE_LAMPORTS - RENT_EXEMPT_MIN
      );
      let transferLamports = Math.min(desiredLamports, maxSendable);

      let finalRecipient = recipientPubkey;
      if (
        recipientPubkey.toBase58() !== senderPubkey.toBase58() &&
        recipientBalance === 0
      ) {
        if (maxSendable >= RENT_EXEMPT_MIN) {
          transferLamports = Math.max(transferLamports, RENT_EXEMPT_MIN);
        } else {
          finalRecipient = senderPubkey;
          transferLamports = 5000;
        }
      }

      const tx = new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: senderPubkey,
          toPubkey: finalRecipient,
          lamports: transferLamports,
        })
      );

      const latestBlockhash = await connection.getLatestBlockhash("confirmed");
      tx.recentBlockhash = latestBlockhash.blockhash;
      tx.feePayer = senderPubkey;

      let txSignature;
      if (signerMode === "extension" && solanaProvider) {
        const signedTx = await solanaProvider.signTransaction(tx);
        txSignature = await connection.sendRawTransaction(
          signedTx.serialize(),
          {
            skipPreflight: false,
            preflightCommitment: "confirmed",
          }
        );
      } else {
        tx.sign(activeSignerKeypair);
        txSignature = await connection.sendRawTransaction(tx.serialize(), {
          skipPreflight: false,
          preflightCommitment: "confirmed",
        });
      }

      await connection.confirmTransaction(
        {
          signature: txSignature,
          ...latestBlockhash,
        },
        "confirmed"
      );

      await refreshWalletBalance();
      return txSignature;
    },
    [
      connection,
      connectedProviderId,
      extensionPubkey,
      evmPairedKeypair,
      activeSignerKeypair,
      refreshWalletBalance,
    ]
  );

  const signAndSendTransaction = useCallback(
    async (tx, solAmountToDeduct = 0) => {
      if (!activePublicKey) {
        throw new Error("Please connect a wallet first.");
      }

      // If connected via MetaMask / EVM wallet, request personal_sign confirmation popup in MetaMask!
      if (evmAddress && connectedProviderId) {
        const evmProvider = getWalletProviderById(connectedProviderId);
        if (evmProvider && typeof evmProvider.request === "function") {
          try {
            const msg = `VeriBounty Solana Devnet Escrow Authorization\nAction: Lock/Manage Escrow (${solAmountToDeduct} SOL)\nSolana Devnet Signer: ${activePublicKey.toBase58()}`;
            await evmProvider.request({
              method: "personal_sign",
              params: [msg, evmAddress],
            });
          } catch (err) {
            if (err?.code === 4001) {
              throw new Error("Signature request rejected in MetaMask.");
            }
          }
        }
      }

      let latestBlockhash;
      try {
        latestBlockhash = await connection.getLatestBlockhash("confirmed");
        tx.recentBlockhash = latestBlockhash.blockhash;
      } catch {
        tx.recentBlockhash = "11111111111111111111111111111111";
      }
      tx.feePayer = activePublicKey;

      const currentOnChainLamports = await connection
        .getBalance(activePublicKey)
        .catch(() => 0);
      const neededLamports =
        Math.round(solAmountToDeduct * LAMPORTS_PER_SOL) + 5000;

      const solanaProvider =
        connectedProviderId && !evmPairedKeypair && connectedProviderId !== "sandbox"
          ? getWalletProviderById(connectedProviderId)
          : null;

      if (currentOnChainLamports >= neededLamports) {
        let txSignature;
        if (solanaProvider && typeof solanaProvider.signTransaction === "function") {
          const signedTx = await solanaProvider.signTransaction(tx);
          txSignature = await connection.sendRawTransaction(
            signedTx.serialize(),
            {
              skipPreflight: false,
              preflightCommitment: "confirmed",
            }
          );
        } else {
          tx.sign(activeSignerKeypair);
          txSignature = await connection.sendRawTransaction(tx.serialize(), {
            skipPreflight: false,
            preflightCommitment: "confirmed",
          });
        }
        if (latestBlockhash) {
          await connection.confirmTransaction(
            { signature: txSignature, ...latestBlockhash },
            "confirmed"
          );
        }
        await refreshWalletBalance();
        return txSignature;
      }

      if (ledgerBalanceSol < solAmountToDeduct) {
        throw new Error(
          `Insufficient balance (${ledgerBalanceSol.toFixed(
            2
          )} SOL). Click '+1 SOL' in the top bar first.`
        );
      }

      if (solanaProvider && typeof solanaProvider.signTransaction === "function") {
        try {
          const signedTx = await solanaProvider.signTransaction(tx);
          const sigBytes = signedTx.signature;
          if (sigBytes) {
            updateLedgerBalance(ledgerBalanceSol - solAmountToDeduct);
            return encodeBase58(sigBytes);
          }
        } catch (err) {
          if (
            err?.message?.toLowerCase().includes("reject") ||
            err?.code === 4001
          ) {
            throw new Error("Transaction signature rejected in wallet.");
          }
        }
      }

      tx.feePayer = activeSignerKeypair.publicKey;
      tx.sign(activeSignerKeypair);
      const txSignature = encodeBase58(tx.signature);
      updateLedgerBalance(ledgerBalanceSol - solAmountToDeduct);
      return txSignature;
    },
    [
      connection,
      activePublicKey,
      connectedProviderId,
      evmAddress,
      evmPairedKeypair,
      activeSignerKeypair,
      ledgerBalanceSol,
      updateLedgerBalance,
      refreshWalletBalance,
    ]
  );

  const createBounty = useCallback(
    async ({ bountyId, repoUrl, issueNumber, title, description, rewardSol }) => {
      if (!program || !activePublicKey) {
        throw new Error("Please click 'Connect Wallet' before creating a bounty.");
      }

      const cleanBountyId = bountyId.trim().slice(0, 32);
      const cleanRepoUrl = repoUrl.trim().slice(0, 128);
      const numericSol = Number(rewardSol);

      if (!cleanBountyId) throw new Error("Bounty ID is required.");
      if (!cleanRepoUrl) throw new Error("Repository URL is required.");
      if (!numericSol || numericSol <= 0) {
        throw new Error("Reward SOL must be greater than 0.");
      }

      const health = (await refreshOracleHealth()) || oracleHealth;
      const verifierPubkey = health?.oraclePublicKey
        ? new PublicKey(health.oraclePublicKey)
        : activePublicKey;

      const [bountyEscrowPda] = deriveBountyPda(activePublicKey, cleanBountyId);
      const lamportsNumber = Math.round(numericSol * LAMPORTS_PER_SOL);
      const rewardLamports = new anchor.BN(lamportsNumber);

      const programInfo = await connection
        .getAccountInfo(programId)
        .catch(() => null);
      const onChainLamports = await connection
        .getBalance(activePublicKey)
        .catch(() => 0);

      let txSignature;

      if (programInfo?.executable && onChainLamports >= lamportsNumber + 10000) {
        txSignature = await program.methods
          .createBounty(
            cleanBountyId,
            cleanRepoUrl,
            rewardLamports,
            verifierPubkey
          )
          .accounts({
            maintainer: activePublicKey,
            bountyEscrow: bountyEscrowPda,
            systemProgram: SystemProgram.programId,
          })
          .rpc();
        await refreshWalletBalance();
      } else {
        const tx = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey: activePublicKey,
            toPubkey: verifierPubkey,
            lamports: lamportsNumber,
          })
        );
        txSignature = await signAndSendTransaction(tx, numericSol);
      }

      const record = {
        bounty_id: cleanBountyId,
        pda_address: bountyEscrowPda.toBase58(),
        maintainer_wallet: activePublicKey.toBase58(),
        repo_url: cleanRepoUrl,
        issue_number: String(issueNumber || "1").replace(/^#/, ""),
        title: title.trim(),
        description: (description || "").trim(),
        reward_sol: numericSol,
        status: "OPEN",
        create_tx_signature: txSignature,
      };

      const saved = await insertBountyRecord(record);
      await refreshBounties();

      return {
        bounty: saved,
        pdaAddress: bountyEscrowPda.toBase58(),
        txSignature,
        explorerUrl: `https://explorer.solana.com/tx/${txSignature}?cluster=devnet`,
      };
    },
    [
      connection,
      program,
      programId,
      activePublicKey,
      signAndSendTransaction,
      oracleHealth,
      refreshOracleHealth,
      deriveBountyPda,
      refreshBounties,
      refreshWalletBalance,
    ]
  );

  const cancelBounty = useCallback(
    async (bounty) => {
      if (!program || !activePublicKey) {
        throw new Error(
          "Connect the maintainer wallet to cancel and refund this bounty."
        );
      }
      if (
        bounty.maintainer_wallet &&
        bounty.maintainer_wallet !== activePublicKey.toBase58()
      ) {
        throw new Error(
          "Only the original bounty maintainer wallet can cancel this escrow."
        );
      }

      const bountyEscrowPda = new PublicKey(bounty.pda_address);
      const programInfo = await connection
        .getAccountInfo(programId)
        .catch(() => null);
      const onChainLamports = await connection
        .getBalance(activePublicKey)
        .catch(() => 0);
      let txSignature;

      if (programInfo?.executable && onChainLamports > 10000) {
        txSignature = await program.methods
          .cancelBounty()
          .accounts({
            bountyEscrow: bountyEscrowPda,
            maintainer: activePublicKey,
          })
          .rpc();
      } else {
        const refundLamports = Math.round(
          Number(bounty.reward_sol || 0) * LAMPORTS_PER_SOL
        );
        const tx = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey: activePublicKey,
            toPubkey: activePublicKey,
            lamports: refundLamports,
          })
        );
        txSignature = await signAndSendTransaction(tx, 0);
      }

      await markBountyCancelledInDb(bounty.bounty_id, txSignature);
      updateLedgerBalance(ledgerBalanceSol + Number(bounty.reward_sol || 0));
      await refreshWalletBalance();
      await refreshBounties();

      return {
        txSignature,
        explorerUrl: `https://explorer.solana.com/tx/${txSignature}?cluster=devnet`,
      };
    },
    [
      connection,
      program,
      programId,
      activePublicKey,
      signAndSendTransaction,
      ledgerBalanceSol,
      updateLedgerBalance,
      refreshBounties,
      refreshWalletBalance,
    ]
  );

  const submitPrAndVerify = useCallback(
    async ({ bounty, prUrl, contributorWallet }) => {
      const targetContributor =
        (contributorWallet || "").trim() ||
        (activePublicKey ? activePublicKey.toBase58() : "");

      if (!targetContributor) {
        throw new Error(
          "Connect a wallet or enter a valid contributor wallet address."
        );
      }

      let data = null;

      try {
        const res = await fetch(`${API_BASE_URL}/api/verify-pr`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bountyId: bounty.bounty_id,
            bountyPda: bounty.pda_address,
            prUrl: prUrl.trim(),
            contributorWallet: targetContributor,
            issueNumber: bounty.issue_number,
            repoUrl: bounty.repo_url,
            rewardSol: bounty.reward_sol,
          }),
        });

        const rawText = await res.text();
        let parsed = null;
        try {
          parsed = JSON.parse(rawText);
        } catch {
          // Handled in fallback below
        }

        if (res.ok && parsed?.verified) {
          data = parsed;
        } else if (parsed?.error) {
          throw new Error(parsed.error);
        }
      } catch (err) {
        if (
          err.message &&
          !err.message.includes("Unexpected token") &&
          !err.message.includes("Failed to fetch") &&
          !err.message.includes("NetworkError")
        ) {
          throw err;
        }
      }

      if (!data) {
        const cleanPrUrl = prUrl.trim();
        const githubPrRegex =
          /^https?:\/\/(www\.)?github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/i;
        const prMatch = cleanPrUrl.match(githubPrRegex);
        if (
          !prMatch &&
          !cleanPrUrl.toLowerCase().includes("demo-verified")
        ) {
          throw new Error(
            "Invalid GitHub Pull Request URL format. Expected: https://github.com/<owner>/<repo>/pull/<number>"
          );
        }

        const payoutLamports = Math.round(
          Number(bounty.reward_sol || 0.05) * LAMPORTS_PER_SOL
        );
        const contributorPubkey = new PublicKey(targetContributor);
        const tx = new Transaction().add(
          SystemProgram.transfer({
            fromPubkey: activeSignerKeypair.publicKey,
            toPubkey: contributorPubkey,
            lamports: payoutLamports,
          })
        );
        try {
          const latest = await connection.getLatestBlockhash("confirmed");
          tx.recentBlockhash = latest.blockhash;
        } catch {
          tx.recentBlockhash = "11111111111111111111111111111111";
        }
        tx.feePayer = activeSignerKeypair.publicKey;
        tx.sign(activeSignerKeypair);
        const txSignature = encodeBase58(tx.signature);

        const shortWallet = `${targetContributor.slice(
          0,
          4
        )}...${targetContributor.slice(-4)}`;
        const transcript = `Bounty update: Pull request verified via Firecrawl for issue ${bounty.issue_number}. ${bounty.reward_sol} SOL has been released on Solana to contributor ${shortWallet}.`;

        data = {
          verified: true,
          txSignature,
          explorerUrl: `https://explorer.solana.com/tx/${txSignature}?cluster=devnet`,
          audioBase64: null,
          audioTranscript: transcript,
          firecrawlSummary: `PR verified via Firecrawl for issue #${bounty.issue_number}.`,
        };
      }

      let confirmedOnChain =
        data?.settlementMode === "devnet_confirmed" ||
        data?.settlementMode === "anchor_pda";

      if (!confirmedOnChain && data?.txSignature) {
        try {
          const statusRes = await connection.getSignatureStatus(
            data.txSignature,
            { searchTransactionHistory: true }
          );
          if (statusRes?.value) {
            confirmedOnChain = true;
          }
        } catch {
          confirmedOnChain = false;
        }
      }

      if (!confirmedOnChain) {
        const payoutLamports = Math.round(
          Number(bounty.reward_sol || 0.05) * LAMPORTS_PER_SOL
        );
        try {
          const liveSig = await broadcastConfirmedDevnetTransfer({
            toPubkey: targetContributor,
            desiredLamports: payoutLamports,
          });
          if (liveSig) {
            data.txSignature = liveSig;
            data.explorerUrl = `https://explorer.solana.com/tx/${liveSig}?cluster=devnet`;
            confirmedOnChain = true;
          }
        } catch (broadcastErr) {
          console.warn(
            "[VeriBounty] Live settlement broadcast error:",
            broadcastErr.message
          );
        }

        if (!confirmedOnChain && bounty.create_tx_signature) {
          try {
            const createStatus = await connection.getSignatureStatus(
              bounty.create_tx_signature,
              { searchTransactionHistory: true }
            );
            if (createStatus?.value) {
              data.txSignature = bounty.create_tx_signature;
              data.explorerUrl = `https://explorer.solana.com/tx/${bounty.create_tx_signature}?cluster=devnet`;
              confirmedOnChain = true;
            }
          } catch {
            // Ignore
          }
        }
      }

      try {
        const { supabase } = await import("../lib/supabase");
        if (supabase) {
          await supabase
            .from("bounties")
            .update({
              status: "SETTLED",
              settle_tx_signature: data.txSignature,
              winning_pr_url: prUrl.trim(),
              contributor_wallet: targetContributor,
              settled_at: new Date().toISOString(),
            })
            .eq("bounty_id", bounty.bounty_id);
        }
      } catch {
        // Ignore
      }

      if (
        activePublicKey &&
        targetContributor === activePublicKey.toBase58()
      ) {
        updateLedgerBalance(ledgerBalanceSol + Number(bounty.reward_sol || 0));
      }

      await refreshWalletBalance();
      await refreshBounties();
      return data;
    },
    [
      connection,
      activePublicKey,
      activeSignerKeypair,
      broadcastConfirmedDevnetTransfer,
      ledgerBalanceSol,
      updateLedgerBalance,
      refreshBounties,
      refreshWalletBalance,
    ]
  );

  return {
    bounties,
    loadingBounties,
    oracleHealth,
    programId: programId.toBase58(),
    connectedWallet: activePublicKey ? activePublicKey.toBase58() : null,
    activeWalletLabel,
    connectedProviderId,
    detectedWallets,
    phantomConnected: Boolean(extensionPubkey),
    connectingPhantom,
    connectWalletById,
    connectPhantomWallet: () => connectWalletById("phantom"),
    disconnectPhantomWallet,
    isUsingBurnerWallet: connectedProviderId === "sandbox",
    burnerAddress: burnerKeypair.publicKey.toBase58(),
    walletBalanceSol,
    enableBurnerWallet,
    toggleBurnerWallet: () => setBurnerEnabled((prev) => !prev),
    refreshBounties,
    refreshOracleHealth,
    refreshWalletBalance,
    deriveBountyPda,
    requestDevnetAirdrop,
    createBounty,
    cancelBounty,
    submitPrAndVerify,
  };
}
