import React from "react";
import { Lock, CheckCircle2, FolderGit2, Terminal } from "lucide-react";

export default function MetricsStrip({ bounties, programId, oracleHealth }) {
  const openBounties = bounties.filter((b) => b.status === "OPEN");
  const settledBounties = bounties.filter((b) => b.status === "SETTLED");

  const totalEscrowedSol = openBounties.reduce(
    (sum, b) => sum + Number(b.reward_sol || 0),
    0
  );
  const settledPayoutsSol = settledBounties.reduce(
    (sum, b) => sum + Number(b.reward_sol || 0),
    0
  );

  return (
    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Card 1: Warm Cream Hero Metric Card */}
      <div className="rounded-2xl border border-[#F8F6F0]/25 bg-cream-card p-5 text-[#0A1128] shadow-xl transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#1A2752]">
          <span>Total Escrowed (Active PDAs)</span>
          <Lock className="h-4 w-4 text-[#F05342]" />
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-extrabold text-[#0A1128]">
            {totalEscrowedSol.toFixed(2)}
          </span>
          <span className="rounded bg-[#0A1128] px-1.5 py-0.5 font-mono text-[11px] font-bold text-[#FF9E8E]">
            SOL
          </span>
        </div>
        <p className="mt-1.5 font-mono text-[11px] text-[#1A2752]/80">
          Locked in program-owned BountyEscrow PDAs
        </p>
      </div>

      {/* Card 2: Open Bounties */}
      <div className="rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-5 transition hover:-translate-y-0.5 hover:border-[#FF6B5B]/40">
        <div className="flex items-center justify-between text-xs font-semibold text-[#DFDAD0]">
          <span>Open Bounties</span>
          <FolderGit2 className="h-4 w-4 text-[#FF9E8E]" />
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-extrabold text-[#F8F6F0]">
            {openBounties.length}
          </span>
          <span className="font-mono text-xs text-[#B8B2A6]">
            / {bounties.length} total
          </span>
        </div>
        <p className="mt-1.5 font-mono text-[11px] text-[#B8B2A6]">
          Awaiting GitHub PR verification via Firecrawl
        </p>
      </div>

      {/* Card 3: Settled Payouts */}
      <div className="rounded-2xl border border-[#FF6B5B]/35 bg-navy-card p-5 transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between text-xs font-semibold text-[#DFDAD0]">
          <span>Settled Payouts</span>
          <CheckCircle2 className="h-4 w-4 text-[#FF6B5B]" />
        </div>
        <div className="mt-2.5 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-extrabold text-[#FF9E8E]">
            {settledPayoutsSol.toFixed(2)}
          </span>
          <span className="font-mono text-xs font-bold text-[#FF6B5B]">
            SOL
          </span>
        </div>
        <p className="mt-1.5 font-mono text-[11px] text-[#B8B2A6]">
          {settledBounties.length} autonomous PR releases settled
        </p>
      </div>

      {/* Card 4: Anchor Program & Oracle */}
      <div className="rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-5 transition hover:-translate-y-0.5">
        <div className="flex items-center justify-between text-xs font-semibold text-[#DFDAD0]">
          <span>Anchor Program &amp; Oracle</span>
          <Terminal className="h-4 w-4 text-[#FF9E8E]" />
        </div>
        <div className="mt-2.5 space-y-1 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#B8B2A6]">Program:</span>
            <a
              href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="text-[#F8F6F0] underline decoration-[#FF6B5B]/50 underline-offset-2 hover:text-[#FF9E8E]"
            >
              {programId.slice(0, 6)}...{programId.slice(-4)}
            </a>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#B8B2A6]">Oracle API:</span>
            <span className="text-[#FF9E8E]">
              {oracleHealth?.status === "ok" ? "ONLINE (Devnet)" : "READY"}
            </span>
          </div>
        </div>
        <p className="mt-1.5 font-mono text-[11px] text-[#B8B2A6]">
          Seeds: [b&quot;bounty&quot;, maintainer, bounty_id]
        </p>
      </div>
    </section>
  );
}
