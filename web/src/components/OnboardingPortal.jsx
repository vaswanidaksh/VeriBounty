import React, { useState } from "react";
import {
  ShieldCheck,
  Wallet,
  Zap,
  Lock,
  GitPullRequest,
  ArrowRight,
  CheckCircle2,
  Coins,
  Loader2,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import ArchitectureAnimator from "./ArchitectureAnimator";

export default function OnboardingPortal({
  connectedWallet,
  phantomConnected,
  connectingPhantom,
  onConnectPhantom,
  onUseInstantWallet,
  walletBalanceSol,
  onRequestAirdrop,
  onSelectRole,
  programId,
  oracleHealth,
}) {
  const [airdropping, setAirdropping] = useState(false);
  const [copied, setCopied] = useState(false);

  const isPhantomInstalled =
    typeof window !== "undefined" &&
    Boolean(window.phantom?.solana?.isPhantom || window.solana?.isPhantom);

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
    <div className="min-h-screen px-4 py-8 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Top Minimal Brand Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F8F6F0]/10 pb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF6B5B] to-[#FF8E72] shadow-lg shadow-[#FF6B5B]/25">
              <ShieldCheck className="h-5 w-5 text-[#0A1128]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-extrabold tracking-tight text-[#F8F6F0]">
                  VeriBounty
                </span>
                <span className="rounded-full border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FF9E8E]">
                  Solana Devnet
                </span>
              </div>
              <p className="text-xs text-[#B8B2A6]">
                Autonomous Open-Source &amp; Security Bug Escrow Protocol
              </p>
            </div>
          </div>

          {connectedWallet && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleAirdrop}
                disabled={airdropping}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F8F6F0]/15 bg-[#111B3A] px-3.5 py-2 font-mono text-xs font-medium text-[#F8F6F0] transition hover:border-[#FF6B5B]/50 disabled:opacity-50"
              >
                {airdropping ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF6B5B]" />
                ) : (
                  <Coins className="h-3.5 w-3.5 text-[#FF6B5B]" />
                )}
                <span>Airdrop +1.00 SOL</span>
              </button>

              <div className="inline-flex items-center gap-2 rounded-xl border border-[#FF6B5B]/40 bg-[#111B3A]/90 px-3.5 py-2 font-mono text-xs text-[#F8F6F0]">
                <span className="h-2 w-2 rounded-full bg-[#FF6B5B]" />
                <span>
                  {phantomConnected ? "Phantom:" : "Devnet:"}{" "}
                  {connectedWallet.slice(0, 4)}...{connectedWallet.slice(-4)}
                </span>
                <span className="rounded bg-[#FF6B5B]/20 px-1.5 py-0.5 text-[11px] font-semibold text-[#FF9E8E]">
                  {walletBalanceSol !== null
                    ? `${walletBalanceSol.toFixed(2)} SOL`
                    : "2.00 SOL"}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="text-[#B8B2A6] hover:text-[#F8F6F0]"
                  title="Copy wallet address"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-[#FF6B5B]" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Hero Section */}
        <section className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-5 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F8F6F0]/15 bg-[#111B3A]/80 px-3.5 py-1.5 font-mono text-xs text-[#DFDAD0]">
              <Sparkles className="h-3.5 w-3.5 text-[#FF6B5B]" />
              <span>Solana Anchor • Firecrawl • ElevenLabs • Supabase</span>
            </div>

            <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-[#F8F6F0] sm:text-5xl">
              Zero Spam PRs.{" "}
              <span className="text-gradient-coral-cream">
                Instant Trustless Bounty Payouts.
              </span>
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-[#DFDAD0] sm:text-base">
              Maintainers lock native SOL inside a program-owned{" "}
              <code className="rounded bg-[#111B3A] px-1.5 py-0.5 font-mono text-xs text-[#FF9E8E]">
                BountyEscrow
              </code>{" "}
              PDA. When a contributor submits a GitHub Pull Request, our
              Firecrawl Oracle verifies the fix, releases SOL on-chain in
              milliseconds, and delivers an ElevenLabs voice briefing.
            </p>
          </div>

          {/* Step 1 Card: Wallet Detection & Connection */}
          <div className="rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-6 shadow-2xl lg:col-span-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#FF6B5B]/20 px-2.5 py-1 font-mono text-[11px] font-bold text-[#FF9E8E]">
                STEP 1 OF 2 // WALLET GATE
              </span>
              <span className="font-mono text-xs text-[#B8B2A6]">
                {isPhantomInstalled
                  ? "Phantom Detected ✓"
                  : "Browser Sandbox Ready"}
              </span>
            </div>

            <h2 className="mt-3 text-lg font-bold text-[#F8F6F0]">
              {connectedWallet
                ? "Solana Devnet Wallet Connected"
                : "Connect Your Solana Devnet Wallet"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#DFDAD0]">
              {connectedWallet
                ? "Your wallet is active on Solana Devnet. Choose your workspace role below to enter the platform."
                : "Connect your Phantom extension on Solana Devnet or activate the built-in Devnet sandbox wallet to begin."}
            </p>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={onConnectPhantom}
                disabled={connectingPhantom}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-xs font-bold transition ${
                  phantomConnected
                    ? "border border-[#FF6B5B]/50 bg-[#FF6B5B]/15 text-[#F8F6F0]"
                    : "bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] text-[#0A1128] shadow-lg shadow-[#FF6B5B]/20 hover:opacity-95"
                }`}
              >
                <span className="flex items-center gap-2">
                  {connectingPhantom ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Wallet className="h-4 w-4" />
                  )}
                  <span>
                    {phantomConnected
                      ? `Phantom Connected (${connectedWallet.slice(0, 6)}...${connectedWallet.slice(-4)})`
                      : "Connect Phantom Wallet (Devnet)"}
                  </span>
                </span>
                {phantomConnected ? (
                  <CheckCircle2 className="h-4 w-4 text-[#FF6B5B]" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </button>

              {!phantomConnected && (
                <button
                  type="button"
                  onClick={onUseInstantWallet}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 font-mono text-xs font-semibold transition ${
                    connectedWallet
                      ? "border-[#F8F6F0]/30 bg-[#1A2752]/70 text-[#F8F6F0]"
                      : "border-[#F8F6F0]/15 bg-[#0A1128] text-[#DFDAD0] hover:border-[#F8F6F0]/35"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-[#FF6B5B]" />
                    <span>
                      {connectedWallet
                        ? `Using Instant Devnet Wallet (${connectedWallet.slice(0, 6)}...${connectedWallet.slice(-4)})`
                        : "Use Instant Devnet Sandbox Wallet"}
                    </span>
                  </span>
                  {connectedWallet && (
                    <CheckCircle2 className="h-4 w-4 text-[#FF6B5B]" />
                  )}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Step 2: Strict Role Selection Cards (Maintainer Studio vs Contributor Hub) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF9E8E]">
                STEP 2 OF 2 // ROLE SEPARATION
              </span>
              <h2 className="mt-0.5 text-xl font-bold text-[#F8F6F0]">
                Select Your Dedicated Role Workspace
              </h2>
            </div>
            <p className="text-xs text-[#B8B2A6]">
              Each role loads its own dedicated sidebar, permissions, and
              on-chain actions.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* Role Card 1: Maintainer Studio (Warm Cream Card for High Editorial Contrast) */}
            <div className="group relative flex flex-col justify-between rounded-2xl border border-[#F8F6F0]/25 bg-cream-card p-6 text-[#0A1128] shadow-2xl transition-all duration-300 hover:-translate-y-1">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A1128] px-3 py-1 font-mono text-[11px] font-semibold text-[#F8F6F0]">
                    <Lock className="h-3 w-3 text-[#FF6B5B]" />
                    ROLE 01 // REPOSITORY MAINTAINER
                  </span>
                  <span className="font-mono text-xs font-bold text-[#F05342]">
                    ESCROW STUDIO
                  </span>
                </div>

                <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-[#0A1128]">
                  Maintainer Escrow Studio
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#1A2752]">
                  Built for open-source maintainers and solo founders. Lock
                  native SOL into deterministic{" "}
                  <code className="rounded bg-[#0A1128]/10 px-1.5 py-0.5 font-mono font-semibold">
                    BountyEscrow
                  </code>{" "}
                  PDAs, listen to 15-second ElevenLabs audio briefings on settled
                  fixes, and cancel or refund unclaimed escrows.
                </p>

                <ul className="mt-4 space-y-2 text-xs font-medium text-[#111B3A]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F05342]" />
                    <span>
                      Deploy &amp; fund on-chain{" "}
                      <code className="font-mono">create_bounty</code> PDAs
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F05342]" />
                    <span>
                      Play ElevenLabs TTS executive voice briefings
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#F05342]" />
                    <span>
                      Reclaim SOL &amp; PDA rent via{" "}
                      <code className="font-mono">cancel_bounty</code>
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectRole("MAINTAINER")}
                disabled={!connectedWallet}
                className="mt-6 flex w-full items-center justify-between rounded-xl bg-[#0A1128] px-5 py-3.5 text-xs font-bold text-[#F8F6F0] transition hover:bg-[#16224A] disabled:opacity-40"
              >
                <span>Enter Maintainer Escrow Studio</span>
                <ArrowRight className="h-4 w-4 text-[#FF6B5B]" />
              </button>
            </div>

            {/* Role Card 2: Contributor Hub (Deep Navy + Coral Glow Card) */}
            <div className="group relative flex flex-col justify-between rounded-2xl border border-coral-glow bg-navy-card p-6 text-[#F8F6F0] shadow-2xl transition-all duration-300 hover:-translate-y-1">
              <div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#FF9E8E]">
                    <GitPullRequest className="h-3 w-3 text-[#FF6B5B]" />
                    ROLE 02 // OPEN-SOURCE CONTRIBUTOR
                  </span>
                  <span className="font-mono text-xs font-bold text-[#FF9E8E]">
                    BOUNTY HUB
                  </span>
                </div>

                <h3 className="mt-4 text-2xl font-extrabold tracking-tight text-[#F8F6F0]">
                  Contributor Bounty Hub
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#DFDAD0]">
                  Built for builders and security researchers. Browse verified
                  SOL escrows, submit your GitHub Pull Request URL for automated
                  Firecrawl verification, receive instant zero-fee payouts, and
                  climb the on-chain leaderboard.
                </p>

                <ul className="mt-4 space-y-2 text-xs font-medium text-[#EFECE4]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B5B]" />
                    <span>
                      Explore active SOL bounties with verifiable PDA locks
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B5B]" />
                    <span>
                      Trigger autonomous Firecrawl PR scraping &amp;{" "}
                      <code className="font-mono text-[#FF9E8E]">
                        verify_and_release
                      </code>
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B5B]" />
                    <span>
                      Track verified PRs &amp; SOL earnings on the Leaderboard
                    </span>
                  </li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectRole("CONTRIBUTOR")}
                disabled={!connectedWallet}
                className="mt-6 flex w-full items-center justify-between rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-5 py-3.5 text-xs font-bold text-[#0A1128] shadow-lg shadow-[#FF6B5B]/25 transition hover:opacity-95 disabled:opacity-40"
              >
                <span>Enter Contributor Bounty Hub</span>
                <ArrowRight className="h-4 w-4 text-[#0A1128]" />
              </button>
            </div>
          </div>
        </section>

        {/* Live Interactive Motion Architecture Diagram */}
        <ArchitectureAnimator
          programId={programId}
          oracleHealth={oracleHealth}
        />
      </div>
    </div>
  );
}
