import React, { useState } from "react";
import {
  ShieldCheck,
  Coins,
  Plus,
  Loader2,
  Radio,
  Zap,
  Copy,
  Check,
  Wallet,
  LogOut,
} from "lucide-react";

export default function Navbar({
  onOpenCreateModal,
  onRequestAirdrop,
  oracleHealth,
  activeRole,
  onRoleChange,
  connectedWallet,
  phantomConnected,
  connectingPhantom,
  onConnectPhantom,
  onDisconnectPhantom,
  walletBalanceSol,
}) {
  const [airdropping, setAirdropping] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleAirdrop = async () => {
    if (airdropping) return;
    setAirdropping(true);
    try {
      await onRequestAirdrop();
    } finally {
      setAirdropping(false);
    }
  };

  const handleCopyAddress = (e) => {
    e.stopPropagation();
    if (!connectedWallet) return;
    navigator.clipboard.writeText(connectedWallet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#27272A] bg-[#09090B]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Left: Brand Wordmark & Network Status */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#27272A] bg-[#121215]">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm font-semibold tracking-tight text-zinc-100">
                  VeriBounty
                </span>
                <span className="font-mono text-xs text-zinc-500">//</span>
                <span className="inline-flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Devnet
                </span>
              </div>
              <p className="hidden text-[11px] text-zinc-500 sm:block">
                Autonomous Open-Source &amp; Security Bug Escrow
              </p>
            </div>
          </div>

          {/* Role View Toggle: Maintainer vs Contributor */}
          <div className="hidden items-center rounded-md border border-[#27272A] bg-[#121215] p-0.5 md:flex">
            <button
              type="button"
              onClick={() => onRoleChange("ALL")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                activeRole === "ALL"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              All Views
            </button>
            <button
              type="button"
              onClick={() => onRoleChange("MAINTAINER")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                activeRole === "MAINTAINER"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Maintainer View
            </button>
            <button
              type="button"
              onClick={() => onRoleChange("CONTRIBUTOR")}
              className={`rounded px-2.5 py-1 text-xs font-medium transition ${
                activeRole === "CONTRIBUTOR"
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Contributor View
            </button>
          </div>
        </div>

        {/* Right: Oracle Indicator, Devnet Airdrop, Create Bounty & Direct Phantom / Devnet Wallet */}
        <div className="flex flex-wrap items-center gap-2">
          {oracleHealth?.oraclePublicKey && (
            <div
              title={`Authorized Firecrawl Oracle Verifier: ${oracleHealth.oraclePublicKey}`}
              className="hidden items-center gap-1.5 rounded-md border border-[#27272A] bg-[#121215] px-2.5 py-1.5 font-mono text-xs text-zinc-400 xl:flex"
            >
              <Radio className="h-3.5 w-3.5 text-emerald-400" />
              <span>Oracle:</span>
              <span className="text-zinc-200">
                {oracleHealth.oraclePublicKey.slice(0, 4)}...
                {oracleHealth.oraclePublicKey.slice(-4)}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAirdrop}
            disabled={airdropping}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#27272A] bg-[#121215] px-3 font-mono text-xs font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800/80 disabled:opacity-50"
          >
            {airdropping ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
            ) : (
              <Coins className="h-3.5 w-3.5 text-emerald-400" />
            )}
            <span>Devnet Airdrop (1 SOL)</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateModal}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            <span>Create Bounty</span>
          </button>

          {/* Active Wallet Address + Balance + Copy Button */}
          {connectedWallet && (
            <div className="inline-flex h-9 items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 font-mono text-xs text-emerald-300">
              <Zap className="h-3.5 w-3.5 text-emerald-400" />
              <span>
                {phantomConnected ? "Phantom:" : "Devnet:"}{" "}
                {connectedWallet.slice(0, 4)}...{connectedWallet.slice(-4)} (
                {walletBalanceSol !== null
                  ? `${walletBalanceSol.toFixed(2)} SOL`
                  : "2.00 SOL"}
                )
              </span>
              <button
                type="button"
                onClick={handleCopyAddress}
                title={`Copy wallet address: ${connectedWallet}`}
                className="rounded p-1 text-zinc-300 hover:bg-zinc-800 hover:text-white"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          )}

          {/* Direct Phantom Connect / Disconnect Button (Never gets stuck on "Connecting...") */}
          {phantomConnected ? (
            <button
              type="button"
              onClick={onDisconnectPhantom}
              title="Disconnect Phantom Wallet"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#27272A] bg-[#121215] px-3 font-mono text-xs text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Disconnect</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onConnectPhantom}
              disabled={connectingPhantom}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-purple-500/40 bg-purple-500/15 px-3 font-mono text-xs font-medium text-purple-200 transition hover:bg-purple-500/25 disabled:opacity-50"
            >
              {connectingPhantom ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wallet className="h-3.5 w-3.5 text-purple-300" />
              )}
              <span>Connect Phantom</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
