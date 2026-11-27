import React, { useMemo } from "react";
import {
  Trophy,
  ExternalLink,
  GitPullRequest,
  CheckCircle2,
  Award,
  ArrowUpRight,
} from "lucide-react";

export default function LeaderboardView({
  bounties,
  connectedWallet,
  onSwitchToOpen,
}) {
  const leaderboard = useMemo(() => {
    const settled = (bounties || []).filter(
      (b) => b.status === "SETTLED" && b.contributor_wallet
    );

    const byContributor = new Map();

    for (const bounty of settled) {
      const wallet = bounty.contributor_wallet.trim();
      const existing = byContributor.get(wallet) || {
        contributorWallet: wallet,
        totalSolEarned: 0,
        verifiedPrCount: 0,
        settlements: [],
        repos: new Set(),
        latestSettledAt: bounty.settled_at || bounty.created_at,
      };

      existing.totalSolEarned += Number(bounty.reward_sol || 0);
      existing.verifiedPrCount += 1;
      existing.settlements.push({
        bountyId: bounty.bounty_id,
        title: bounty.title,
        issueNumber: bounty.issue_number,
        rewardSol: Number(bounty.reward_sol || 0),
        prUrl: bounty.winning_pr_url,
        txSignature:
          bounty.settle_tx_signature || bounty.create_tx_signature || "",
        settledAt: bounty.settled_at || bounty.created_at,
      });

      if (bounty.repo_url) {
        const cleanRepo = bounty.repo_url
          .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
          .replace(/\/$/, "");
        if (cleanRepo) existing.repos.add(cleanRepo);
      }

      if (
        bounty.settled_at &&
        (!existing.latestSettledAt ||
          new Date(bounty.settled_at) > new Date(existing.latestSettledAt))
      ) {
        existing.latestSettledAt = bounty.settled_at;
      }

      byContributor.set(wallet, existing);
    }

    return Array.from(byContributor.values())
      .map((entry) => ({
        ...entry,
        repos: Array.from(entry.repos),
      }))
      .sort((a, b) => {
        if (b.totalSolEarned !== a.totalSolEarned) {
          return b.totalSolEarned - a.totalSolEarned;
        }
        return b.verifiedPrCount - a.verifiedPrCount;
      });
  }, [bounties]);

  const totalSettledSol = useMemo(
    () => leaderboard.reduce((sum, item) => sum + item.totalSolEarned, 0),
    [leaderboard]
  );

  const totalVerifiedPrs = useMemo(
    () => leaderboard.reduce((sum, item) => sum + item.verifiedPrCount, 0),
    [leaderboard]
  );

  if (leaderboard.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#27272A] bg-[#121215]/50 p-12 text-center">
        <Trophy className="mx-auto h-8 w-8 text-zinc-500" />
        <h3 className="mt-3 text-sm font-semibold text-zinc-200">
          No contributor settlements recorded yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-zinc-400">
          Contributors appear on the leaderboard automatically once their GitHub
          Pull Request passes Firecrawl verification and settles on Solana
          Devnet.
        </p>
        <button
          type="button"
          onClick={onSwitchToOpen}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#121215] px-4 py-2 font-mono text-xs font-medium text-emerald-400 transition hover:border-emerald-500/40 hover:bg-emerald-500/10"
        >
          <span>Browse Open Bounties to Claim</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Leaderboard Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#27272A] bg-[#121215] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10">
            <Trophy className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-100">
              Verified Open-Source Contributor Leaderboard
            </h2>
            <p className="text-xs text-zinc-400">
              Ranked by trustless SOL payouts settled via Firecrawl &amp; Anchor
              PDA escrow
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
          <div className="rounded border border-[#27272A] bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-500">Contributors: </span>
            <span className="font-semibold text-zinc-100">
              {leaderboard.length}
            </span>
          </div>
          <div className="rounded border border-[#27272A] bg-[#09090B] px-3 py-1.5">
            <span className="text-zinc-500">Verified PRs: </span>
            <span className="font-semibold text-zinc-100">
              {totalVerifiedPrs}
            </span>
          </div>
          <div className="rounded border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5">
            <span className="text-emerald-300/80">Total Disbursed: </span>
            <span className="font-semibold text-emerald-400">
              {totalSettledSol.toFixed(2)} SOL
            </span>
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="overflow-hidden rounded-lg border border-[#27272A] bg-[#121215]">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#27272A] bg-[#09090B] font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Contributor Wallet</th>
                <th className="px-4 py-3">Verified PRs</th>
                <th className="px-4 py-3">Latest PR &amp; Issue</th>
                <th className="px-4 py-3">Latest Settlement Tx</th>
                <th className="px-4 py-3 text-right">Total Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#27272A]">
              {leaderboard.map((entry, idx) => {
                const rank = idx + 1;
                const isCurrentUser =
                  connectedWallet &&
                  connectedWallet === entry.contributorWallet;
                const latestSettlement = entry.settlements[0];

                return (
                  <tr
                    key={entry.contributorWallet}
                    className="transition hover:bg-zinc-900/50"
                  >
                    {/* Rank */}
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded border text-xs font-semibold ${
                          rank === 1
                            ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-400"
                            : rank === 2
                            ? "border-zinc-600 bg-zinc-800 text-zinc-200"
                            : rank === 3
                            ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                            : "border-[#27272A] bg-[#09090B] text-zinc-400"
                        }`}
                      >
                        #{rank}
                      </span>
                    </td>

                    {/* Contributor Wallet */}
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://explorer.solana.com/address/${entry.contributorWallet}?cluster=devnet`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-emerald-400"
                        >
                          <span>
                            {entry.contributorWallet.slice(0, 6)}...
                            {entry.contributorWallet.slice(-6)}
                          </span>
                          <ExternalLink className="h-3 w-3 text-zinc-500" />
                        </a>
                        {isCurrentUser && (
                          <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                            YOU
                          </span>
                        )}
                      </div>
                      {entry.repos.length > 0 && (
                        <span className="mt-0.5 block text-[11px] text-zinc-500">
                          {entry.repos.slice(0, 2).join(", ")}
                        </span>
                      )}
                    </td>

                    {/* Verified PRs Count */}
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                      <span className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-xs text-zinc-200">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        <span>
                          {entry.verifiedPrCount}{" "}
                          {entry.verifiedPrCount === 1 ? "PR" : "PRs"}
                        </span>
                      </span>
                    </td>

                    {/* Latest Verified PR Link */}
                    <td className="px-4 py-3.5">
                      {latestSettlement ? (
                        <div>
                          {latestSettlement.prUrl ? (
                            <a
                              href={latestSettlement.prUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs text-emerald-400 hover:underline"
                            >
                              <GitPullRequest className="h-3.5 w-3.5" />
                              <span>
                                Issue #{latestSettlement.issueNumber} (
                                {latestSettlement.bountyId})
                              </span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="font-mono text-xs text-zinc-300">
                              Issue #{latestSettlement.issueNumber}
                            </span>
                          )}
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-[11px] text-zinc-400">
                            {latestSettlement.title}
                          </p>
                        </div>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>

                    {/* Latest Settlement Tx */}
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono">
                      {latestSettlement?.txSignature ? (
                        <a
                          href={`https://explorer.solana.com/tx/${latestSettlement.txSignature}?cluster=devnet`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded border border-[#27272A] bg-[#09090B] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-400"
                        >
                          <span>
                            {latestSettlement.txSignature.slice(0, 8)}...
                            {latestSettlement.txSignature.slice(-6)}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-zinc-500">—</span>
                      )}
                    </td>

                    {/* Total SOL Earned */}
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono">
                      <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                        <Award className="h-3.5 w-3.5" />
                        <span>{entry.totalSolEarned.toFixed(2)} SOL</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
