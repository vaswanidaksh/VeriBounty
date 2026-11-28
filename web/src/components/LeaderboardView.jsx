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
      <div className="rounded-2xl border border-dashed border-[#F8F6F0]/20 bg-navy-card p-12 text-center">
        <Trophy className="mx-auto h-8 w-8 text-[#FF6B5B]" />
        <h3 className="mt-3 text-sm font-bold text-[#F8F6F0]">
          No contributor settlements recorded yet
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#DFDAD0]">
          Contributors appear on the leaderboard automatically once their GitHub
          Pull Request passes Firecrawl verification and settles on Solana
          Devnet.
        </p>
        <button
          type="button"
          onClick={onSwitchToOpen}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-4 py-2.5 text-xs font-extrabold text-[#0A1128] transition hover:opacity-95"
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#F8F6F0]/15 bg-navy-card px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF6B5B]/20">
            <Trophy className="h-4 w-4 text-[#FF6B5B]" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[#F8F6F0]">
              Verified Open-Source Contributor Leaderboard
            </h2>
            <p className="text-xs text-[#DFDAD0]">
              Ranked by trustless SOL payouts settled via Firecrawl &amp; Anchor
              PDA escrow
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-1.5">
            <span className="text-[#B8B2A6]">Contributors: </span>
            <span className="font-bold text-[#F8F6F0]">
              {leaderboard.length}
            </span>
          </div>
          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-1.5">
            <span className="text-[#B8B2A6]">Verified PRs: </span>
            <span className="font-bold text-[#F8F6F0]">{totalVerifiedPrs}</span>
          </div>
          <div className="rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-3.5 py-1.5 text-[#0A1128]">
            <span className="font-semibold">Total Disbursed: </span>
            <span className="font-extrabold">
              {totalSettledSol.toFixed(2)} SOL
            </span>
          </div>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="overflow-hidden rounded-2xl border border-[#F8F6F0]/15 bg-navy-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#F8F6F0]/12 bg-[#060B19] font-mono text-[11px] uppercase tracking-wider text-[#B8B2A6]">
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-5 py-3.5">Contributor Wallet</th>
                <th className="px-5 py-3.5">Verified PRs</th>
                <th className="px-5 py-3.5">Latest PR &amp; Issue</th>
                <th className="px-5 py-3.5">Latest Settlement Tx</th>
                <th className="px-5 py-3.5 text-right">Total Earned</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F8F6F0]/10">
              {leaderboard.map((entry, idx) => {
                const rank = idx + 1;
                const isCurrentUser =
                  connectedWallet &&
                  connectedWallet === entry.contributorWallet;
                const latestSettlement = entry.settlements[0];

                return (
                  <tr
                    key={entry.contributorWallet}
                    className="transition hover:bg-[#16224A]/40"
                  >
                    {/* Rank */}
                    <td className="whitespace-nowrap px-5 py-4 font-mono">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold ${
                          rank === 1
                            ? "bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] text-[#0A1128]"
                            : rank === 2
                            ? "bg-[#F8F6F0] text-[#0A1128]"
                            : "border border-[#F8F6F0]/15 bg-[#060B19] text-[#DFDAD0]"
                        }`}
                      >
                        #{rank}
                      </span>
                    </td>

                    {/* Contributor Wallet */}
                    <td className="whitespace-nowrap px-5 py-4 font-mono">
                      <div className="flex items-center gap-2">
                        <a
                          href={`https://explorer.solana.com/address/${entry.contributorWallet}?cluster=devnet`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-[#F8F6F0] hover:text-[#FF9E8E]"
                        >
                          <span>
                            {entry.contributorWallet.slice(0, 6)}...
                            {entry.contributorWallet.slice(-6)}
                          </span>
                          <ExternalLink className="h-3 w-3 text-[#FF6B5B]" />
                        </a>
                        {isCurrentUser && (
                          <span className="rounded bg-[#FF6B5B]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF9E8E]">
                            YOU
                          </span>
                        )}
                      </div>
                      {entry.repos.length > 0 && (
                        <span className="mt-0.5 block text-[11px] text-[#B8B2A6]">
                          {entry.repos.slice(0, 2).join(", ")}
                        </span>
                      )}
                    </td>

                    {/* Verified PRs Count */}
                    <td className="whitespace-nowrap px-5 py-4 font-mono">
                      <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F8F6F0]/15 bg-[#060B19] px-2.5 py-1 text-xs text-[#F8F6F0]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#FF6B5B]" />
                        <span>
                          {entry.verifiedPrCount}{" "}
                          {entry.verifiedPrCount === 1 ? "PR" : "PRs"}
                        </span>
                      </span>
                    </td>

                    {/* Latest Verified PR Link */}
                    <td className="px-5 py-4">
                      {latestSettlement ? (
                        <div>
                          {latestSettlement.prUrl ? (
                            <a
                              href={latestSettlement.prUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[#FF9E8E] hover:underline"
                            >
                              <GitPullRequest className="h-3.5 w-3.5" />
                              <span>
                                Issue #{latestSettlement.issueNumber} (
                                {latestSettlement.bountyId})
                              </span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          ) : (
                            <span className="font-mono text-xs text-[#F8F6F0]">
                              Issue #{latestSettlement.issueNumber}
                            </span>
                          )}
                          <p className="mt-0.5 line-clamp-1 max-w-xs text-[11px] text-[#DFDAD0]">
                            {latestSettlement.title}
                          </p>
                        </div>
                      ) : (
                        <span className="text-[#B8B2A6]">—</span>
                      )}
                    </td>

                    {/* Latest Settlement Tx */}
                    <td className="whitespace-nowrap px-5 py-4 font-mono">
                      {latestSettlement?.txSignature ? (
                        <a
                          href={`https://explorer.solana.com/tx/${latestSettlement.txSignature}?cluster=devnet`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#F8F6F0]/15 bg-[#060B19] px-2.5 py-1 text-[11px] text-[#F8F6F0] hover:border-[#FF6B5B]/50 hover:text-[#FF9E8E]"
                        >
                          <span>
                            {latestSettlement.txSignature.slice(0, 8)}...
                            {latestSettlement.txSignature.slice(-6)}
                          </span>
                          <ExternalLink className="h-3 w-3 text-[#FF6B5B]" />
                        </a>
                      ) : (
                        <span className="text-[#B8B2A6]">—</span>
                      )}
                    </td>

                    {/* Total SOL Earned */}
                    <td className="whitespace-nowrap px-5 py-4 text-right font-mono">
                      <span className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-3 py-1 text-xs font-extrabold text-[#0A1128]">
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
