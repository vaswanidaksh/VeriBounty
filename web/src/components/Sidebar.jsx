import React, { useState } from "react";
import {
  ShieldCheck,
  LayoutDashboard,
  Lock,
  Compass,
  Cpu,
  Trophy,
  Plus,
  Coins,
  Loader2,
  Copy,
  Check,
  ArrowLeftRight,
  LogOut,
  Wallet,
} from "lucide-react";

export default function Sidebar({
  activeRole,
  activePage,
  onSelectPage,
  onSwitchRole,
  onReturnToPortal,
  onOpenCreateModal,
  onRequestAirdrop,
  connectedWallet,
  phantomConnected,
  connectingPhantom,
  onConnectPhantom,
  onDisconnectPhantom,
  walletBalanceSol,
  bounties,
}) {
  const [airdropping, setAirdropping] = useState(false);
  const [copied, setCopied] = useState(false);

  const openCount = (bounties || []).filter((b) => b.status === "OPEN").length;
  const settledCount = (bounties || []).filter(
    (b) => b.status === "SETTLED"
  ).length;

  const navItems = [
    {
      id: "OVERVIEW",
      label: "Overview & Flow",
      icon: LayoutDashboard,
      badge: null,
    },
    activeRole === "MAINTAINER"
      ? {
          id: "WORKSPACE",
          label: "Maintainer Studio",
          icon: Lock,
          badge: `${openCount} active`,
        }
      : {
          id: "WORKSPACE",
          label: "Explore Bounties",
          icon: Compass,
          badge: `${openCount} open`,
        },
    {
      id: "ORACLE",
      label: "Oracle Pipeline",
      icon: Cpu,
      badge: `${settledCount} settled`,
    },
    {
      id: "LEADERBOARD",
      label: "Leaderboard",
      icon: Trophy,
      badge: null,
    },
  ];

  const handleAirdrop = async () => {
    if (airdropping) return;
    setAirdropping(true);
    try {
      await onRequestAirdrop();
    } finally {
      setAirdropping(false);
    }
  };

  const handleCopy = () => {
    if (!connectedWallet) return;
    navigator.clipboard.writeText(connectedWallet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside className="flex w-full flex-col justify-between border-b border-[#F8F6F0]/12 bg-[#060B19]/95 p-5 lg:min-h-screen lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="space-y-6">
        {/* Brand Wordmark */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onReturnToPortal}
            className="flex items-center gap-3 text-left group"
          >
            <img
              src="/logo.jpg"
              alt="VeriBounty Logo"
              className="h-9 w-9 rounded-xl border border-[#F8F6F0]/20 object-cover shadow-md shadow-[#FF6B5B]/20"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-[#F8F6F0] group-hover:text-[#FF9E8E]">
                  VeriBounty
                </span>
                <span className="rounded border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF9E8E]">
                  Devnet
                </span>
              </div>
              <span className="block font-mono text-[10px] text-[#B8B2A6]">
                Solana Bug Escrow
              </span>
            </div>
          </button>
        </div>

        {/* Active Persona Role Card */}
        <div
          className={`rounded-xl border p-3.5 ${
            activeRole === "MAINTAINER"
              ? "border-[#F8F6F0]/25 bg-cream-card text-[#0A1128]"
              : "border-[#FF6B5B]/40 bg-[#111B3A] text-[#F8F6F0]"
          }`}
        >
          <div className="flex items-center justify-between">
            <span
              className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                activeRole === "MAINTAINER"
                  ? "text-[#F05342]"
                  : "text-[#FF9E8E]"
              }`}
            >
              ACTIVE WORKSPACE ROLE
            </span>
            <button
              type="button"
              onClick={onSwitchRole}
              title="Switch between Maintainer and Contributor role"
              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold transition ${
                activeRole === "MAINTAINER"
                  ? "bg-[#0A1128] text-[#F8F6F0] hover:bg-[#1A2752]"
                  : "bg-[#FF6B5B] text-[#0A1128] hover:bg-[#FF8E72]"
              }`}
            >
              <ArrowLeftRight className="h-2.5 w-2.5" />
              <span>Switch</span>
            </button>
          </div>
          <div className="mt-1.5 text-sm font-extrabold">
            {activeRole === "MAINTAINER"
              ? "Repository Maintainer"
              : "Open-Source Contributor"}
          </div>
          <p
            className={`mt-0.5 text-[11px] ${
              activeRole === "MAINTAINER" ? "text-[#1A2752]" : "text-[#DFDAD0]"
            }`}
          >
            {activeRole === "MAINTAINER"
              ? "Create SOL escrows, play audio briefings & manage refunds."
              : "Browse open bounties, verify PRs via Firecrawl & claim SOL."}
          </p>
        </div>

        {/* Role-Specific Primary CTA: Only Maintainer sees "+ Lock New Bounty Escrow" */}
        {activeRole === "MAINTAINER" && (
          <button
            type="button"
            onClick={onOpenCreateModal}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-4 py-3 text-xs font-extrabold text-[#0A1128] shadow-lg shadow-[#FF6B5B]/25 transition hover:opacity-95"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span>Lock New Bounty Escrow</span>
          </button>
        )}

        {/* Multi-Page Sidebar Navigation */}
        <nav className="space-y-1.5">
          <span className="px-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B8B2A6]">
            Navigation
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectPage(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                  isActive
                    ? "border border-[#FF6B5B]/45 bg-[#16224A] text-[#F8F6F0] shadow-sm"
                    : "text-[#DFDAD0] hover:bg-[#111B3A]/70 hover:text-[#F8F6F0]"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? "text-[#FF6B5B]" : "text-[#B8B2A6]"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] ${
                      isActive
                        ? "bg-[#FF6B5B]/20 text-[#FF9E8E]"
                        : "bg-[#111B3A] text-[#B8B2A6]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Wallet & Devnet Faucet Dock */}
      <div className="mt-6 space-y-2.5 border-t border-[#F8F6F0]/10 pt-4">
        {connectedWallet && (
          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#0A1128] p-3 font-mono text-xs">
            <div className="flex items-center justify-between text-[11px] text-[#B8B2A6]">
              <span>
                {phantomConnected ? "Phantom Wallet" : "Devnet Wallet"}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[#FF9E8E] hover:underline"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="font-semibold text-[#F8F6F0]">
                {connectedWallet.slice(0, 6)}...{connectedWallet.slice(-4)}
              </span>
              <span className="rounded bg-[#FF6B5B]/20 px-2 py-0.5 text-[11px] font-bold text-[#FF9E8E]">
                {walletBalanceSol !== null
                  ? `${walletBalanceSol.toFixed(2)} SOL`
                  : "2.00 SOL"}
              </span>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleAirdrop}
          disabled={airdropping}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#F8F6F0]/15 bg-[#111B3A] px-3 py-2 font-mono text-xs font-medium text-[#F8F6F0] transition hover:border-[#FF6B5B]/50 disabled:opacity-50"
        >
          {airdropping ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF6B5B]" />
          ) : (
            <Coins className="h-3.5 w-3.5 text-[#FF6B5B]" />
          )}
          <span>Devnet Airdrop (1 SOL)</span>
        </button>

        <div className="flex items-center gap-2">
          {!connectedWallet ? (
            <button
              type="button"
              onClick={onConnectPhantom}
              disabled={connectingPhantom}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 px-3 py-2 font-mono text-xs font-semibold text-[#FF9E8E] transition hover:bg-[#FF6B5B]/25"
            >
              <Wallet className="h-3.5 w-3.5" />
              <span>Connect Phantom</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onDisconnectPhantom}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#F8F6F0]/15 bg-[#0A1128] px-3 py-2 font-mono text-xs text-[#B8B2A6] hover:border-[#FF6B5B]/40 hover:text-[#F8F6F0]"
            >
              <LogOut className="h-3.5 w-3.5 text-[#FF6B5B]" />
              <span>Disconnect</span>
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToPortal}
            title="Return to Role Selection Portal"
            className="rounded-xl border border-[#F8F6F0]/15 bg-[#0A1128] px-3 py-2 font-mono text-xs text-[#DFDAD0] hover:border-[#F8F6F0]/35"
          >
            Portal
          </button>
        </div>
      </div>
    </aside>
  );
}
