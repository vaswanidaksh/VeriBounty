import React from "react";
import {
  Cpu,
  Flame,
  Volume2,
  Database,
  CheckCircle2,
  ExternalLink,
  GitPullRequest,
  ShieldCheck,
} from "lucide-react";

export default function OraclePipelineView({
  bounties,
  programId,
  oracleHealth,
}) {
  const settledBounties = (bounties || []).filter(
    (b) => b.status === "SETTLED"
  );

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FF9E8E]">
              OFF-CHAIN VERIFICATION ORACLE // TELEMETRY
            </span>
            <h2 className="mt-1 text-xl font-extrabold text-[#F8F6F0]">
              Sponsor Stack Integration Status &amp; Settlement Logs
            </h2>
            <p className="mt-1 text-xs text-[#DFDAD0]">
              Real-time status of the Anchor Program, Firecrawl PR Scraper,
              ElevenLabs Voice Synthesizer, and Supabase Ledger.
            </p>
          </div>

          <div className="inline-flex items-center gap-2 rounded-xl border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 px-3.5 py-2 font-mono text-xs font-semibold text-[#FF9E8E]">
            <span className="h-2 w-2 rounded-full bg-[#FF6B5B] animate-ping" />
            <span>
              Oracle API:{" "}
              {oracleHealth?.status === "ok" ? "ONLINE (Devnet)" : "ACTIVE"}
            </span>
          </div>
        </div>

        {/* 4 Sponsor Integration Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19]/90 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-[#FF9E8E]">
                01 // SOLANA ANCHOR
              </span>
              <ShieldCheck className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <h3 className="mt-2 text-sm font-bold text-[#F8F6F0]">
              BountyEscrow PDA
            </h3>
            <p className="mt-1 text-xs text-[#B8B2A6]">
              Native SOL escrow with direct lamport mutation &amp; automatic
              rent reclamation.
            </p>
            <a
              href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 font-mono text-[11px] text-[#FF9E8E] hover:underline"
            >
              <span>
                {programId.slice(0, 8)}...{programId.slice(-6)}
              </span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19]/90 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-[#FF9E8E]">
                02 // FIRECRAWL API
              </span>
              <Flame className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <h3 className="mt-2 text-sm font-bold text-[#F8F6F0]">
              Markdown PR Verifier
            </h3>
            <p className="mt-1 text-xs text-[#B8B2A6]">
              Scrapes live GitHub PR diffs, repository ownership, and target
              issue resolution markers.
            </p>
            <span className="mt-3 inline-block font-mono text-[11px] text-[#F8F6F0]">
              Format: <code className="text-[#FF9E8E]">markdown</code>
            </span>
          </div>

          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19]/90 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-[#FF9E8E]">
                03 // ELEVENLABS TTS
              </span>
              <Volume2 className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <h3 className="mt-2 text-sm font-bold text-[#F8F6F0]">
              Maintainer Voice Alert
            </h3>
            <p className="mt-1 text-xs text-[#B8B2A6]">
              Generates a 15-second executive audio briefing on every verified
              PR settlement.
            </p>
            <span className="mt-3 inline-block font-mono text-[11px] text-[#F8F6F0]">
              Model: <code className="text-[#FF9E8E]">eleven_turbo_v2_5</code>
            </span>
          </div>

          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19]/90 p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold text-[#FF9E8E]">
                04 // SUPABASE DB
              </span>
              <Database className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <h3 className="mt-2 text-sm font-bold text-[#F8F6F0]">
              PostgreSQL &amp; RLS
            </h3>
            <p className="mt-1 text-xs text-[#B8B2A6]">
              Stores bounty metadata, settlement tx hashes, audio payloads, and
              leaderboard ranks.
            </p>
            <span className="mt-3 inline-block font-mono text-[11px] text-[#FF9E8E]">
              Table: public.bounties
            </span>
          </div>
        </div>
      </div>

      {/* Live Oracle Verification Receipt Log */}
      <div className="rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-6">
        <div className="flex items-center justify-between border-b border-[#F8F6F0]/10 pb-4">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#FF6B5B]" />
            <h3 className="text-sm font-bold text-[#F8F6F0]">
              Recent Autonomous Oracle Settlement Receipts (
              {settledBounties.length})
            </h3>
          </div>
          {oracleHealth?.oraclePublicKey && (
            <span className="font-mono text-xs text-[#B8B2A6]">
              Verifier Signer: {oracleHealth.oraclePublicKey.slice(0, 6)}...
              {oracleHealth.oraclePublicKey.slice(-6)}
            </span>
          )}
        </div>

        {settledBounties.length === 0 ? (
          <p className="py-8 text-center font-mono text-xs text-[#B8B2A6]">
            No PR settlements logged yet. Switch to Contributor View and claim
            an open bounty to watch the Oracle pipeline execute live.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {settledBounties.map((b) => (
              <div
                key={b.id || b.bounty_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F8F6F0]/12 bg-[#060B19]/90 p-4 font-mono text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#FF6B5B]" />
                    <span className="font-bold text-[#F8F6F0]">
                      {b.bounty_id}
                    </span>
                    <span className="text-[#B8B2A6]">
                      (Issue #{b.issue_number})
                    </span>
                    <span className="rounded bg-[#FF6B5B]/20 px-2 py-0.5 text-[11px] font-bold text-[#FF9E8E]">
                      {Number(b.reward_sol).toFixed(2)} SOL Released
                    </span>
                  </div>
                  <p className="font-sans text-xs text-[#DFDAD0]">{b.title}</p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {b.winning_pr_url && (
                    <a
                      href={b.winning_pr_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#F8F6F0]/15 bg-[#111B3A] px-2.5 py-1 text-[11px] text-[#F8F6F0] hover:border-[#FF6B5B]/50"
                    >
                      <GitPullRequest className="h-3 w-3 text-[#FF6B5B]" />
                      <span>Scraped PR</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  {(b.settle_tx_signature || b.create_tx_signature) && (
                    <a
                      href={`https://explorer.solana.com/tx/${
                        b.settle_tx_signature || b.create_tx_signature
                      }?cluster=devnet`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B5B] px-2.5 py-1 text-[11px] font-bold text-[#0A1128] hover:bg-[#FF8E72]"
                    >
                      <span>Devnet Explorer Tx</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
