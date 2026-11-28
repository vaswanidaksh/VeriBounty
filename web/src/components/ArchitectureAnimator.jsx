import React, { useState, useEffect } from "react";
import {
  Lock,
  Flame,
  Cpu,
  Volume2,
  Database,
  CheckCircle2,
  Play,
  Pause,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from "lucide-react";

const PIPELINE_NODES = [
  {
    id: 0,
    tag: "STEP 01 // MAINTAINER",
    title: "Lock SOL in BountyEscrow PDA",
    sponsor: "Solana + Anchor",
    icon: Lock,
    accent: "from-[#FF6B5B] to-[#FF8E72]",
    code: 'seeds = [b"bounty", maintainer.key().as_ref(), bounty_id.as_bytes()]',
    detail:
      "Maintainer signs create_bounty via Phantom. Native SOL transfers directly into a deterministic program-owned PDA on Solana Devnet.",
  },
  {
    id: 1,
    tag: "STEP 02 // TRUTH ENGINE",
    title: "Scrape & Validate Live GitHub PR",
    sponsor: "Firecrawl API",
    icon: Flame,
    accent: "from-[#FF8E72] to-[#F8F6F0]",
    code: "firecrawl.scrapeUrl(prUrl, { formats: ['markdown'] })",
    detail:
      "Contributor submits a PR URL. Firecrawl scrapes the live GitHub diff & CI checks into Markdown, confirming target issue resolution without hallucinating.",
  },
  {
    id: 2,
    tag: "STEP 03 // ATOMIC SETTLEMENT",
    title: "Sign verify_and_release on Devnet",
    sponsor: "Solana Oracle",
    icon: Cpu,
    accent: "from-[#FF6B5B] to-[#F05342]",
    code: "**bounty.try_borrow_mut_lamports()? -= payout; // close = maintainer",
    detail:
      "Authorized Oracle verifier signs verify_and_release. Lamports mutate atomically to the contributor wallet while PDA rent reclaims to the maintainer.",
  },
  {
    id: 3,
    tag: "STEP 04 // VOICE BRIEFING",
    title: "Synthesize Maintainer Audio Alert",
    sponsor: "ElevenLabs TTS",
    icon: Volume2,
    accent: "from-[#F8F6F0] to-[#FF8E72]",
    code: 'POST /v1/text-to-speech/{VOICE_ID} (model: "eleven_turbo_v2_5")',
    detail:
      "ElevenLabs generates a 15-second executive voice summary confirming the PR fix and SOL settlement for maintainers reviewing on the go.",
  },
  {
    id: 4,
    tag: "STEP 05 // INDEX & RANK",
    title: "Persist Receipt & Leaderboard",
    sponsor: "Supabase PostgreSQL",
    icon: Database,
    accent: "from-[#FF6B5B] to-[#F8F6F0]",
    code: "UPDATE public.bounties SET status = 'SETTLED', settle_tx_signature = ...",
    detail:
      "Supabase records the verifiable Devnet transaction signature, audio Base64 payload, and updates the live Contributor Leaderboard.",
  },
];

export default function ArchitectureAnimator({
  programId,
  oracleHealth,
  compact = false,
}) {
  const [activeStep, setActiveStep] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % PIPELINE_NODES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [autoPlay]);

  const currentNode = PIPELINE_NODES[activeStep];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/15 bg-[#121C36]/75 shadow-2xl backdrop-blur-2xl ${
        compact ? "p-4 sm:p-5" : "p-6"
      }`}
    >
      {/* Subtle Top Coral/Cream Glow */}
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-[#FF6B5B]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-20 h-56 w-56 rounded-full bg-[#F8F6F0]/5 blur-3xl" />

      {/* Header Row */}
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B5B]/40 bg-[#FF6B5B]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF9E8E]">
            <Sparkles className="h-3 w-3 text-[#FF6B5B]" />
            <span>LIVE AUTONOMOUS ESCROW PIPELINE</span>
          </div>
          <h3
            className={`mt-1.5 font-bold tracking-tight text-[#F8F6F0] ${
              compact ? "text-sm sm:text-base" : "text-lg"
            }`}
          >
            End-to-End Trustless Settlement Motion Architecture
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setAutoPlay((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0A1128]/80 px-3 py-1.5 font-mono text-[11px] text-[#F8F6F0] transition hover:border-[#FF6B5B]/50"
        >
          {autoPlay ? (
            <>
              <Pause className="h-3 w-3 text-[#FF6B5B]" />
              <span>Pause Flow</span>
            </>
          ) : (
            <>
              <Play className="h-3 w-3 text-[#FF6B5B]" />
              <span>Auto-Animate</span>
            </>
          )}
        </button>
      </div>

      {/* Interactive 5-Node Motion Pipeline: Horizontal swipe strip on mobile, 5-column grid on sm+ */}
      <div className="no-scrollbar relative mt-4 flex gap-2.5 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0">
        {PIPELINE_NODES.map((node, index) => {
          const Icon = node.icon;
          const isCurrent = index === activeStep;
          const isCompleted = index < activeStep;

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => {
                setActiveStep(index);
                setAutoPlay(false);
              }}
              className={`group relative flex min-w-[175px] shrink-0 flex-col justify-between rounded-xl border p-3 text-left transition-all duration-300 sm:min-w-0 sm:shrink ${
                isCurrent
                  ? "border-coral-glow -translate-y-0.5 bg-[#182650]/95"
                  : isCompleted
                  ? "border-white/20 bg-[#111B3A]/70 hover:border-white/35"
                  : "border-white/10 bg-[#0A1128]/60 hover:border-white/25"
              }`}
            >
              {index < PIPELINE_NODES.length - 1 && (
                <div className="pointer-events-none absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 sm:block">
                  <ArrowRight
                    className={`h-3.5 w-3.5 transition-colors duration-300 ${
                      isCurrent || isCompleted
                        ? "text-[#FF6B5B]"
                        : "text-white/20"
                    }`}
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br ${
                      isCurrent
                        ? node.accent
                        : "from-[#1A2752] to-[#111B3A]"
                    } transition-all duration-300`}
                  >
                    <Icon
                      className={`h-3.5 w-3.5 ${
                        isCurrent ? "text-[#0A1128]" : "text-[#F8F6F0]/80"
                      }`}
                    />
                  </div>

                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                      isCurrent
                        ? "bg-[#FF6B5B]/20 text-[#FF9E8E]"
                        : isCompleted
                        ? "bg-white/10 text-[#F8F6F0]/80"
                        : "bg-[#0A1128] text-[#B8B2A6]"
                    }`}
                  >
                    0{index + 1}
                  </span>
                </div>

                <div className="mt-2.5">
                  <span className="block font-mono text-[9px] uppercase tracking-wider text-[#FF9E8E]">
                    {node.sponsor}
                  </span>
                  <h4 className="mt-0.5 text-[11px] font-bold leading-snug text-[#F8F6F0]">
                    {node.title}
                  </h4>
                </div>
              </div>

              <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#0A1128]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isCurrent
                      ? "w-full bg-gradient-to-r from-[#FF6B5B] to-[#F8F6F0]"
                      : isCompleted
                      ? "w-full bg-[#FF6B5B]/50"
                      : "w-0"
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Node Live Inspector Box */}
      <div className="mt-3.5 grid grid-cols-1 gap-3 rounded-xl border border-white/12 bg-[#070C1C]/90 p-3.5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-[#FF6B5B] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#0A1128]">
              {currentNode.tag}
            </span>
            <span className="font-mono text-[11px] font-semibold text-[#F8F6F0]">
              {currentNode.title}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#DFDAD0]">
            {currentNode.detail}
          </p>
          <div className="mt-2.5 overflow-x-auto rounded-lg border border-white/10 bg-[#0A1128] px-3 py-1.5 font-mono text-[10px] text-[#FF9E8E]">
            <code>{currentNode.code}</code>
          </div>
        </div>

        {/* Live Telemetry Column */}
        <div className="flex flex-col justify-between rounded-lg border border-white/10 bg-[#0A1128]/90 p-3 font-mono text-[11px]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#B8B2A6]">Cluster:</span>
              <span className="inline-flex items-center gap-1.5 text-[#F8F6F0]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FF6B5B]" />
                Solana Devnet
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#B8B2A6]">Program ID:</span>
              <a
                href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[#FF9E8E] hover:underline"
              >
                <span>
                  {programId?.slice(0, 6)}...{programId?.slice(-4)}
                </span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#B8B2A6]">Oracle Signer:</span>
              <span className="text-[#F8F6F0]">
                {oracleHealth?.oraclePublicKey
                  ? `${oracleHealth.oraclePublicKey.slice(0, 6)}...${oracleHealth.oraclePublicKey.slice(-4)}`
                  : "Active"}
              </span>
            </div>
          </div>

          <div className="mt-2 flex items-center gap-1.5 border-t border-white/10 pt-2 text-[10px] text-[#DFDAD0]">
            <CheckCircle2 className="h-3 w-3 text-[#FF6B5B]" />
            <span>Zero-Custody PDA Lamport Mutation</span>
          </div>
        </div>
      </div>
    </div>
  );
}
