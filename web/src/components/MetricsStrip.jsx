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
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-lg border border-[#27272A] bg-[#121215] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Total Escrowed (Active PDAs)</span>
          <Lock className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold text-zinc-100">
            {totalEscrowedSol.toFixed(2)}
          </span>
          <span className="font-mono text-xs text-emerald-400">SOL</span>
        </div>
        <p className="mt-1 font-mono text-[11px] text-zinc-500">
          Locked in program-owned BountyEscrow PDAs
        </p>
      </div>

      <div className="rounded-lg border border-[#27272A] bg-[#121215] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Open Bounties</span>
          <FolderGit2 className="h-4 w-4 text-zinc-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold text-zinc-100">
            {openBounties.length}
          </span>
          <span className="font-mono text-xs text-zinc-500">
            / {bounties.length} total
          </span>
        </div>
        <p className="mt-1 font-mono text-[11px] text-zinc-500">
          Awaiting GitHub PR verification via Firecrawl
        </p>
      </div>

      <div className="rounded-lg border border-[#27272A] bg-[#121215] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Settled Payouts</span>
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="font-mono text-2xl font-semibold text-emerald-400">
            {settledPayoutsSol.toFixed(2)}
          </span>
          <span className="font-mono text-xs text-emerald-400">SOL</span>
        </div>
        <p className="mt-1 font-mono text-[11px] text-zinc-500">
          {settledBounties.length} autonomous PR releases settled
        </p>
      </div>

      <div className="rounded-lg border border-[#27272A] bg-[#121215] p-4">
        <div className="flex items-center justify-between text-xs text-zinc-400">
          <span>Anchor Program &amp; Oracle</span>
          <Terminal className="h-4 w-4 text-zinc-400" />
        </div>
        <div className="mt-2 space-y-1 font-mono text-xs">
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Program:</span>
            <a
              href={`https://explorer.solana.com/address/${programId}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="text-zinc-200 underline decoration-zinc-700 underline-offset-2 hover:text-emerald-400"
            >
              {programId.slice(0, 6)}...{programId.slice(-4)}
            </a>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-zinc-500">Oracle API:</span>
            <span
              className={
                oracleHealth?.status === "ok"
                  ? "text-emerald-400"
                  : "text-amber-400"
              }
            >
              {oracleHealth?.status === "ok" ? "ONLINE (Devnet)" : "STANDBY"}
            </span>
          </div>
        </div>
        <p className="mt-1 font-mono text-[11px] text-zinc-500">
          Seeds: [b&quot;bounty&quot;, maintainer, bounty_id]
        </p>
      </div>
    </section>
  );
}
