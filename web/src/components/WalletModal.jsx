import React, { useState } from "react";
import {
  X,
  Wallet,
  CheckCircle2,
  ExternalLink,
  Zap,
  Loader2,
  ShieldCheck,
} from "lucide-react";

export default function WalletModal({
  isOpen,
  onClose,
  detectedWallets,
  onConnectWalletProvider,
}) {
  const [connectingId, setConnectingId] = useState(null);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSelect = async (walletOption) => {
    setError(null);
    setConnectingId(walletOption.id);
    try {
      await onConnectWalletProvider(walletOption.id);
      onClose();
    } catch (err) {
      setError(err.message || `Could not connect to ${walletOption.name}.`);
    } finally {
      setConnectingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B19]/80 p-3 backdrop-blur-md sm:p-4">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-[#F8F6F0]/20 bg-[#0A1128] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#F8F6F0]/12 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF6B5B]/20">
              <Wallet className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F8F6F0]">
                Connect a Wallet
              </h2>
              <p className="text-[11px] text-[#B8B2A6]">
                Supports Solana &amp; EVM (MetaMask) Browser Extensions
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#B8B2A6] hover:bg-[#111B3A] hover:text-[#F8F6F0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-3 p-5">
          {error && (
            <div className="rounded-xl border border-[#FF6B5B]/50 bg-[#FF6B5B]/15 px-3.5 py-2.5 font-mono text-xs text-[#FF9E8E]">
              {error}
            </div>
          )}

          <div className="space-y-2">
            {detectedWallets.map((w) => {
              const isConnecting = connectingId === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelect(w)}
                  disabled={Boolean(connectingId)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3.5 text-left transition ${
                    w.detected
                      ? "border-[#FF6B5B]/45 bg-[#111B3A] hover:bg-[#16224A]"
                      : "border-[#F8F6F0]/12 bg-[#060B19]/80 hover:border-[#F8F6F0]/25"
                  } disabled:opacity-50`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-extrabold ${w.badgeColor}`}
                    >
                      {w.id === "sandbox" ? (
                        <Zap className="h-4 w-4" />
                      ) : (
                        w.shortCode
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#F8F6F0]">
                          {w.name}
                        </span>
                        {w.chainTag && (
                          <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-[#DFDAD0]">
                            {w.chainTag}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#B8B2A6]">
                        {w.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isConnecting ? (
                      <Loader2 className="h-4 w-4 animate-spin text-[#FF6B5B]" />
                    ) : w.id === "sandbox" ? (
                      <span className="rounded-full bg-[#FF6B5B]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FF9E8E]">
                        Instant
                      </span>
                    ) : w.detected ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Detected</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5 font-mono text-[10px] text-[#B8B2A6]">
                        <span>Install</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#F8F6F0]/10 bg-[#060B19] p-3 text-[11px] text-[#B8B2A6]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#FF6B5B]" />
            <span>
              MetaMask &amp; EVM wallets automatically pair with a deterministic
              Solana Devnet Ed25519 signer so you can lock and claim SOL
              bounties seamlessly.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
