import React, { useMemo, useEffect } from "react";
import ReactDOM from "react-dom/client";
import { Buffer } from "buffer";
import {
  ConnectionProvider,
  WalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import {
  PhantomWalletAdapter,
  SolflareWalletAdapter,
} from "@solana/wallet-adapter-wallets";
import { clusterApiUrl } from "@solana/web3.js";
import App from "./App";
import "@solana/wallet-adapter-react-ui/styles.css";
import "./index.css";

window.Buffer = window.Buffer || Buffer;

// Clear stuck MetaMask wallet selection from localStorage so WalletMultiButton never hangs on "Connecting..."
try {
  const savedWallet = localStorage.getItem("walletName");
  if (savedWallet && savedWallet.toLowerCase().includes("metamask")) {
    localStorage.removeItem("walletName");
  }
} catch {
  // Ignore storage access errors
}

function Root() {
  const endpoint = useMemo(
    () => import.meta.env.VITE_SOLANA_RPC_URL || clusterApiUrl("devnet"),
    []
  );

  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter()],
    []
  );

  useEffect(() => {
    try {
      const savedWallet = localStorage.getItem("walletName");
      if (savedWallet && savedWallet.toLowerCase().includes("metamask")) {
        localStorage.removeItem("walletName");
      }
    } catch {
      // Ignore
    }
  }, []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={false}>
        <WalletModalProvider>
          <App />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
