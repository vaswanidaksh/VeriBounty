import React, { useState } from "react";
import {
  ArrowUpRight,
  Coins,
  Loader2,
  Copy,
  Check,
  MapPin,
  Wallet,
  LogOut,
  Zap,
} from "lucide-react";
import ArchitectureAnimator from "./ArchitectureAnimator";

export default function OnboardingPortal({
  connectedWallet,
  phantomConnected,
  connectingPhantom,
  onConnectPhantom,
  onDisconnectWallet,
  onUseInstantWallet,
  walletBalanceSol,
  onRequestAirdrop,
  onSelectRole,
  programId,
  oracleHealth,
  bounties = [],
}) {
  const [airdropping, setAirdropping] = useState(false);
  const [copied, setCopied] = useState(false);
  const [focusedRole, setFocusedRole] = useState("CONTRIBUTOR");

  const openCount = bounties.filter((b) => b.status === "OPEN").length;
  const settledCount = bounties.filter((b) => b.status === "SETTLED").length;
  const totalEscrowedSol = bounties
    .filter((b) => b.status === "OPEN")
    .reduce((sum, b) => sum + Number(b.reward_sol || 0), 0);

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
    <div className="min-h-screen text-[#F6EFE4]">
      <section className="bg-fluted-hero relative flex min-h-screen flex-col justify-between overflow-hidden px-4 py-5 sm:px-10 sm:py-8 lg:px-14">
        {/* TOP BAR: Responsive on Mobile & Desktop */}
        <header className="relative z-20 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Left Logo + Wordmark */}
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.jpg"
                alt="VeriBounty Logo"
                className="h-9 w-9 rounded-xl border border-white/20 object-cover shadow-lg shadow-black/40 sm:h-10 sm:w-10"
              />
              <span className="text-base font-semibold tracking-tight text-[#F6EFE4] sm:text-lg">
                VeriBounty
              </span>
            </div>

            {/* Center Floating Translucent Glass Pill Nav (Desktop/Tablet) */}
            <nav className="hidden items-center gap-1 rounded-full border border-white/15 bg-[#15203B]/55 p-1.5 backdrop-blur-2xl md:flex">
              <button
                type="button"
                onClick={() => onSelectRole("CONTRIBUTOR")}
                className="inline-flex items-center gap-2 rounded-full bg-white/12 px-4 py-1.5 text-xs font-medium text-[#F6EFE4] transition hover:bg-white/20"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#F25F3A]" />
                <span>Bounties</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectRole("MAINTAINER")}
                className="rounded-full px-4 py-1.5 text-xs font-medium text-[#F6EFE4]/75 transition hover:bg-white/10 hover:text-[#F6EFE4]"
              >
                Escrow Studio
              </button>
              <button
                type="button"
                onClick={() => onSelectRole("CONTRIBUTOR")}
                className="rounded-full px-4 py-1.5 text-xs font-medium text-[#F6EFE4]/75 transition hover:bg-white/10 hover:text-[#F6EFE4]"
              >
                Architecture
              </button>
              <a
                href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="rounded-full px-4 py-1.5 text-xs font-medium text-[#F6EFE4]/75 transition hover:bg-white/10 hover:text-[#F6EFE4]"
              >
                Solana Devnet
              </a>
            </nav>

            {/* Right Controls: Faucet + Wallet + Disconnect */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleAirdrop}
                disabled={airdropping}
                title="Request +1.00 Devnet SOL Airdrop"
                className="inline-flex h-9 items-center gap-1 rounded-full bg-[#F6EFE4] px-3 text-xs font-semibold text-[#0D1528] shadow-lg transition hover:bg-white disabled:opacity-50 sm:h-10 sm:px-3.5"
              >
                {airdropping ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#F25F3A]" />
                ) : (
                  <Coins className="h-3.5 w-3.5 text-[#F25F3A]" />
                )}
                <span>+1 SOL</span>
              </button>

              {connectedWallet ? (
                <>
                  <button
                    type="button"
                    onClick={handleCopy}
                    title="Click to copy wallet address"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#15203B]/65 px-3 font-mono text-[11px] text-[#F6EFE4] backdrop-blur-xl transition hover:border-white/30 sm:h-10 sm:gap-2 sm:px-4 sm:text-xs"
                  >
                    <Wallet className="h-3.5 w-3.5 shrink-0 text-[#F25F3A]" />
                    <span>
                      {connectedWallet.slice(0, 4)}...{connectedWallet.slice(-3)}
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-[#FF9E8E]">
                      {walletBalanceSol !== null
                        ? `${walletBalanceSol.toFixed(1)}◎`
                        : "2.0◎"}
                    </span>
                    {copied ? (
                      <Check className="h-3 w-3 shrink-0 text-[#F25F3A]" />
                    ) : (
                      <Copy className="h-3 w-3 shrink-0 text-[#F6EFE4]/60 hover:text-[#F6EFE4]" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onDisconnectWallet}
                    title="Disconnect Wallet"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#15203B]/65 px-2.5 font-mono text-xs text-[#F6EFE4]/80 backdrop-blur-xl transition hover:border-[#F25F3A]/60 hover:bg-[#F25F3A]/15 hover:text-[#F6EFE4] sm:h-10 sm:px-3.5"
                  >
                    <LogOut className="h-3.5 w-3.5 text-[#F25F3A]" />
                    <span className="hidden sm:inline">Disconnect</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onConnectPhantom}
                    disabled={connectingPhantom}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#F25F3A] px-3.5 font-mono text-xs font-semibold text-[#F6EFE4] shadow-lg transition hover:bg-[#FF714D] disabled:opacity-50 sm:h-10 sm:px-4"
                  >
                    <Wallet className="h-3.5 w-3.5" />
                    <span>Phantom</span>
                  </button>

                  <button
                    type="button"
                    onClick={onUseInstantWallet}
                    title="Use Instant Devnet Sandbox Wallet"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-[#15203B]/65 px-3 font-mono text-xs text-[#F6EFE4]/85 backdrop-blur-xl transition hover:border-white/30 sm:h-10 sm:px-3.5"
                  >
                    <Zap className="h-3.5 w-3.5 text-[#F25F3A]" />
                    <span>Sandbox</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Mobile Scrollable Pill Nav Strip (Visible only on <768px) */}
          <nav className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-full border border-white/15 bg-[#15203B]/55 p-1 backdrop-blur-2xl md:hidden">
            <button
              type="button"
              onClick={() => onSelectRole("CONTRIBUTOR")}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-medium text-[#F6EFE4]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#F25F3A]" />
              <span>Bounties</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectRole("MAINTAINER")}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F6EFE4]/80"
            >
              Escrow Studio
            </button>
            <button
              type="button"
              onClick={() => onSelectRole("CONTRIBUTOR")}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F6EFE4]/80"
            >
              Architecture
            </button>
            <a
              href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#F6EFE4]/80"
            >
              Solana Devnet
            </a>
          </nav>
        </header>

        {/* MIDDLE ROW: Architecture Animator on Left (8 cols) + Floating Role Card on Right (4 cols) */}
        <div className="relative z-10 my-auto grid grid-cols-1 items-center gap-5 py-5 lg:grid-cols-12 lg:gap-6 lg:py-6">
          {/* Left: Compact Live Autonomous Escrow Pipeline Card */}
          <div className="min-w-0 lg:col-span-8">
            <ArchitectureAnimator
              programId={programId}
              oracleHealth={oracleHealth}
              compact
            />
          </div>

          {/* Right: Floating Frosted Glass Workspace Selector Card */}
          <div className="flex justify-center lg:col-span-4 lg:justify-end">
            <div className="w-full max-w-md rounded-3xl border border-white/15 bg-[#1B2540]/55 p-4 shadow-2xl backdrop-blur-2xl sm:p-5 lg:max-w-sm">
              <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#F6EFE4]/50" />

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#F6EFE4]/80">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F6EFE4]/70" />
                  <span>Solana Devnet • Zero-Fee PDA</span>
                </span>
                {connectedWallet ? (
                  <button
                    type="button"
                    onClick={onDisconnectWallet}
                    className="font-mono text-[11px] text-[#FF8E72] hover:underline"
                  >
                    Disconnect
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onConnectPhantom}
                    className="font-mono text-[11px] text-[#FF8E72] hover:underline"
                  >
                    Connect Phantom
                  </button>
                )}
              </div>

              {/* Inner Card 1: Contributor Bounty Hub */}
              <button
                type="button"
                onClick={() => {
                  setFocusedRole("CONTRIBUTOR");
                  onSelectRole("CONTRIBUTOR");
                }}
                onMouseEnter={() => setFocusedRole("CONTRIBUTOR")}
                className={`mt-3.5 block w-full rounded-2xl border p-3.5 text-left transition-all sm:p-4 ${
                  focusedRole === "CONTRIBUTOR"
                    ? "border-white/25 bg-white/[0.11] shadow-lg"
                    : "border-white/10 bg-white/[0.06] hover:bg-white/[0.1]"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F6EFE4]">
                    Contributor Hub
                  </span>
                  <span className="text-[11px] text-[#F6EFE4]/70">
                    Firecrawl Verified
                  </span>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <div>
                    <span className="block text-[10px] text-[#F6EFE4]/60">
                      Open Escrows
                    </span>
                    <span className="text-lg font-semibold tracking-tight text-[#F6EFE4] sm:text-xl">
                      {openCount} Bounties
                    </span>
                  </div>

                  <span className="rounded-full bg-[#0D1528]/55 px-2.5 py-1 font-mono text-[10px] text-[#F6EFE4]/85">
                    Instant SOL
                  </span>

                  <div className="text-right">
                    <span className="block text-[10px] text-[#F6EFE4]/60">
                      Available Pool
                    </span>
                    <span className="text-lg font-semibold tracking-tight text-[#F6EFE4] sm:text-xl">
                      {totalEscrowedSol.toFixed(2)} SOL
                    </span>
                  </div>
                </div>
              </button>

              {/* Inner Card 2: Maintainer Escrow Studio */}
              <button
                type="button"
                onClick={() => {
                  setFocusedRole("MAINTAINER");
                  onSelectRole("MAINTAINER");
                }}
                onMouseEnter={() => setFocusedRole("MAINTAINER")}
                className={`mt-3 block w-full rounded-2xl border p-3.5 text-left transition-all sm:p-4 ${
                  focusedRole === "MAINTAINER"
                    ? "border-white/25 bg-white/[0.11] shadow-lg"
                    : "border-white/10 bg-white/[0.06] hover:bg-white/[0.1]"
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F6EFE4]">
                    Maintainer Studio
                  </span>
                  <span className="text-[11px] text-[#F6EFE4]/70">
                    ElevenLabs Audio
                  </span>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2">
                  <div>
                    <span className="block text-[10px] text-[#F6EFE4]/60">
                      Action
                    </span>
                    <span className="text-lg font-semibold tracking-tight text-[#F6EFE4] sm:text-xl">
                      Lock PDA
                    </span>
                  </div>

                  <span className="rounded-full bg-[#0D1528]/55 px-2.5 py-1 font-mono text-[10px] text-[#F6EFE4]/85">
                    0% Fee
                  </span>

                  <div className="text-right">
                    <span className="block text-[10px] text-[#F6EFE4]/60">
                      Settled PRs
                    </span>
                    <span className="text-lg font-semibold tracking-tight text-[#F6EFE4] sm:text-xl">
                      {settledCount} Fixed
                    </span>
                  </div>
                </div>
              </button>

              {/* Bottom Coral Pill Tag inside Floating Card */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectRole(focusedRole)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F25F3A] px-4 py-1.5 text-xs font-semibold text-[#F6EFE4] shadow-md transition hover:bg-[#FF714D]"
                >
                  <span>
                    {focusedRole === "CONTRIBUTOR"
                      ? "Claim PR Bounties"
                      : "Deploy New Escrow"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onUseInstantWallet}
                  className="font-mono text-[11px] text-[#F6EFE4]/70 hover:text-[#F6EFE4]"
                >
                  {phantomConnected
                    ? "Phantom Active ✓"
                    : connectedWallet
                    ? "Sandbox Ready ✓"
                    : "Enable Sandbox →"}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM ANCHOR ROW: Editorial Cream Headline Left | Coral Pill & Secondary Link Right */}
        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-normal leading-[1.06] tracking-tight text-[#F6EFE4] sm:text-5xl lg:text-6xl">
              Bounties that settle
              <br />
              in a heartbeat.
            </h1>
            <p className="mt-3 max-w-md text-xs leading-relaxed text-[#F6EFE4]/75 sm:mt-4 sm:text-sm">
              Programmatic SOL escrow by the repository, verified live by
              Firecrawl. No spam PRs, no payout ghosting, just verified code
              settled straight to your wallet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pb-1 sm:gap-6">
            <button
              type="button"
              onClick={() => onSelectRole("CONTRIBUTOR")}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#F25F3A] px-6 py-3.5 text-sm font-semibold text-[#F6EFE4] shadow-xl shadow-[#F25F3A]/25 transition hover:bg-[#FF714D] sm:flex-initial"
            >
              <span>Explore bounties</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onSelectRole("MAINTAINER")}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-3.5 text-sm font-medium text-[#F6EFE4]/90 transition hover:text-white sm:flex-initial sm:border-0 sm:bg-transparent sm:p-0"
            >
              <span>Open Maintainer Studio</span>
              <ArrowUpRight className="h-4 w-4 opacity-75" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
