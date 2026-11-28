import React, { useRef, useState, useEffect } from "react";
import {
  ExternalLink,
  GitPullRequest,
  Volume2,
  VolumeX,
  Lock,
  CheckCircle2,
  XCircle,
  Trash2,
  Loader2,
  Github,
} from "lucide-react";

/**
 * Extracts { owner, repo } from a GitHub repository URL
 */
function parseGithubOwnerRepo(repoUrl) {
  if (!repoUrl) return null;
  const match = repoUrl
    .trim()
    .match(/github\.com\/([^/]+)\/([^/#?]+)/i);
  if (!match) return null;
  return {
    owner: match[1],
    repo: match[2].replace(/\.git$/i, ""),
  };
}

export default function BountyCard({
  bounty,
  connectedWallet,
  activeRole,
  onOpenClaimModal,
  onCancelBounty,
}) {
  const audioRef = useRef(null);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [repoPulls, setRepoPulls] = useState([]);
  const [loadingPulls, setLoadingPulls] = useState(false);

  const isMaintainerOwner =
    connectedWallet &&
    bounty.maintainer_wallet &&
    connectedWallet === bounty.maintainer_wallet;

  const repoShort = (bounty.repo_url || "")
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/\/$/, "");

  // Fetch live GitHub Pull Requests for this bounty's repository so Maintainer Studio displays real repo PRs
  useEffect(() => {
    const parsed = parseGithubOwnerRepo(bounty.repo_url);
    if (!parsed) return;

    let cancelled = false;
    setLoadingPulls(true);
    fetch(
      `https://api.github.com/repos/${parsed.owner}/${parsed.repo}/pulls?state=all&per_page=5`
    )
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!cancelled && Array.isArray(data)) {
          setRepoPulls(data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingPulls(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bounty.repo_url]);

  const handleToggleAudio = () => {
    if (bounty.audio_briefing_base64) {
      if (!audioRef.current) {
        audioRef.current = new Audio(bounty.audio_briefing_base64);
        audioRef.current.onended = () => setPlayingAudio(false);
      }
      if (playingAudio) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        setPlayingAudio(false);
      } else {
        setPlayingAudio(true);
        audioRef.current.play().catch(() => setPlayingAudio(false));
      }
      return;
    }

    if ("speechSynthesis" in window) {
      if (playingAudio) {
        window.speechSynthesis.cancel();
        setPlayingAudio(false);
        return;
      }
      const shortContributor = bounty.contributor_wallet
        ? `${bounty.contributor_wallet.slice(0, 4)}...${bounty.contributor_wallet.slice(-4)}`
        : "contributor";
      const utterance = new SpeechSynthesisUtterance(
        `Bounty update: Pull request verified via Firecrawl for issue ${bounty.issue_number}. ${bounty.reward_sol} SOL has been released on Solana to contributor ${shortContributor}.`
      );
      utterance.onend = () => setPlayingAudio(false);
      setPlayingAudio(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleCancelClick = async () => {
    if (cancelling) return;
    setCancelling(true);
    try {
      await onCancelBounty(bounty);
    } finally {
      setCancelling(false);
    }
  };

  const statusBadge = () => {
    if (bounty.status === "SETTLED") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F8F6F0]/30 bg-[#F8F6F0] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#0A1128]">
          <CheckCircle2 className="h-3 w-3 text-[#F05342]" />
          SETTLED
        </span>
      );
    }
    if (bounty.status === "CANCELLED") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F8F6F0]/15 bg-[#060B19] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#B8B2A6]">
          <XCircle className="h-3 w-3" />
          CANCELLED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6B5B]/45 bg-[#FF6B5B]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#FF9E8E]">
        <Lock className="h-3 w-3 text-[#FF6B5B]" />
        OPEN ESCROW
      </span>
    );
  };

  const activeTxSig =
    bounty.settle_tx_signature || bounty.create_tx_signature || "";

  return (
    <article className="group flex flex-col justify-between rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-5 shadow-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B5B]/45 sm:p-6">
      <div>
        {/* Top Row: Repo Badge, Bounty ID, Status & Reward Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bounty.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F8F6F0]/15 bg-[#060B19] px-2.5 py-1 font-mono text-xs text-[#F8F6F0] transition hover:border-[#FF6B5B]/50"
            >
              <Github className="h-3.5 w-3.5 text-[#FF9E8E]" />
              <span>{repoShort || "github.com/repo"}</span>
              <span className="text-[#FF6B5B]">#{bounty.issue_number}</span>
            </a>

            <span className="rounded-lg border border-[#F8F6F0]/10 bg-[#0A1128] px-2 py-1 font-mono text-[11px] text-[#B8B2A6]">
              {bounty.bounty_id}
            </span>

            {statusBadge()}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-3 py-1 font-mono text-xs font-extrabold text-[#0A1128] shadow-md shadow-[#FF6B5B]/20">
            <span>{Number(bounty.reward_sol).toFixed(2)} SOL</span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="mt-3.5 text-base font-bold text-[#F8F6F0] transition-colors group-hover:text-[#FF9E8E]">
          {bounty.title}
        </h3>
        {bounty.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#DFDAD0]">
            {bounty.description}
          </p>
        )}

        {/* Metadata Grid: PDA, Maintainer, Tx Signature */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-xl border border-[#F8F6F0]/12 bg-[#060B19]/90 p-3.5 font-mono text-[11px] text-[#DFDAD0] sm:grid-cols-3">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#B8B2A6]">
              BountyEscrow PDA
            </span>
            <a
              href={`https://explorer.solana.com/address/${bounty.pda_address}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 text-[#F8F6F0] hover:text-[#FF9E8E]"
            >
              <span>
                {bounty.pda_address?.slice(0, 6)}...
                {bounty.pda_address?.slice(-6)}
              </span>
              <ExternalLink className="h-3 w-3 text-[#FF6B5B]" />
            </a>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#B8B2A6]">
              Maintainer
            </span>
            <span className="mt-0.5 block text-[#F8F6F0]">
              {bounty.maintainer_wallet?.slice(0, 6)}...
              {bounty.maintainer_wallet?.slice(-4)}
              {isMaintainerOwner && (
                <span className="ml-1.5 rounded bg-[#FF6B5B]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF9E8E]">
                  YOU
                </span>
              )}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-[#B8B2A6]">
              {bounty.settle_tx_signature ? "Settlement Tx" : "Escrow Lock Tx"}
            </span>
            {activeTxSig ? (
              <a
                href={`https://explorer.solana.com/tx/${activeTxSig}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 inline-flex items-center gap-1 text-[#FF9E8E] hover:underline"
              >
                <span>
                  {activeTxSig.slice(0, 8)}...{activeTxSig.slice(-6)}
                </span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="mt-0.5 block text-[#B8B2A6]">—</span>
            )}
          </div>
        </div>

        {/* Repository GitHub Pull Requests Section (Visible in Both Maintainer Studio & Contributor Hub) */}
        <div className="mt-3.5 rounded-xl border border-[#F8F6F0]/12 bg-[#060B19]/80 p-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF9E8E]">
              <GitPullRequest className="h-3.5 w-3.5 text-[#FF6B5B]" />
              <span>Repository GitHub Pull Requests</span>
            </span>
            <a
              href={`${(bounty.repo_url || "").replace(/\/$/, "")}/pulls`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#DFDAD0] hover:text-[#FF9E8E]"
            >
              <span>View on GitHub</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          {/* 1. If a Winning / Claimed PR URL is saved on this bounty, display it prominently */}
          {bounty.winning_pr_url && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FF6B5B]/35 bg-[#FF6B5B]/10 px-3 py-2 font-mono text-xs">
              <a
                href={bounty.winning_pr_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 break-all font-semibold text-[#F8F6F0] hover:text-[#FF9E8E]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#FF6B5B]" />
                <span>{bounty.winning_pr_url.replace(/\?.*$/, "")}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
              <span className="rounded bg-[#FF6B5B] px-1.5 py-0.5 text-[10px] font-bold text-[#0A1128]">
                VERIFIED PR
              </span>
            </div>
          )}

          {/* 2. Live GitHub PRs fetched from the repository via GitHub API */}
          {loadingPulls ? (
            <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-[#B8B2A6]">
              <Loader2 className="h-3 w-3 animate-spin text-[#FF6B5B]" />
              <span>Syncing live PRs from {repoShort}...</span>
            </div>
          ) : repoPulls.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              {repoPulls.slice(0, 3).map((pr) => (
                <div
                  key={pr.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0A1128] px-3 py-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <a
                      href={pr.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#F8F6F0] hover:text-[#FF9E8E]"
                    >
                      <span className="text-[#FF6B5B]">#{pr.number}</span>
                      <span className="truncate">{pr.title}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                    <span className="ml-2 font-mono text-[10px] text-[#B8B2A6]">
                      by @{pr.user?.login}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        pr.merged_at
                          ? "bg-purple-500/20 text-purple-300"
                          : pr.state === "open"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {pr.merged_at ? "MERGED" : pr.state}
                    </span>

                    {bounty.status === "OPEN" && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenClaimModal({
                            ...bounty,
                            prefilledPrUrl: pr.html_url,
                          })
                        }
                        className="rounded-lg bg-[#FF6B5B] px-2.5 py-1 font-mono text-[10px] font-bold text-[#0A1128] hover:bg-[#FF8E72]"
                      >
                        {activeRole === "MAINTAINER"
                          ? "Verify & Release"
                          : "Claim with PR"}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            !bounty.winning_pr_url && (
              <p className="mt-1.5 font-mono text-[11px] text-[#B8B2A6]">
                No public PRs detected on {repoShort} yet — click{" "}
                <span className="text-[#FF9E8E]">
                  {activeRole === "MAINTAINER"
                    ? "Verify PR & Release"
                    : "Submit PR & Claim"}
                </span>{" "}
                below to verify a PR URL.
              </p>
            )
          )}
        </div>

        {/* Settled Proof Bar & ElevenLabs Audio Player */}
        {bounty.status === "SETTLED" && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF6B5B]/30 bg-[#FF6B5B]/10 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#F8F6F0]">
              {bounty.contributor_wallet && (
                <span className="text-[#DFDAD0]">
                  Paid to:{" "}
                  <span className="font-semibold text-[#F8F6F0]">
                    {bounty.contributor_wallet.slice(0, 6)}...
                    {bounty.contributor_wallet.slice(-4)}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleAudio}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F8F6F0] px-3 py-1 font-mono text-[11px] font-bold text-[#0A1128] transition hover:bg-[#EFECE4]"
            >
              {playingAudio ? (
                <>
                  <VolumeX className="h-3.5 w-3.5 text-[#F05342]" />
                  <span>Stop Briefing</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5 text-[#F05342]" />
                  <span>Play ElevenLabs Briefing</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      {bounty.status === "OPEN" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F8F6F0]/10 pt-4">
          {activeRole === "CONTRIBUTOR" ? (
            <>
              <button
                type="button"
                onClick={() => onOpenClaimModal(bounty)}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-4 py-2 text-xs font-extrabold text-[#0A1128] shadow-md shadow-[#FF6B5B]/20 transition hover:opacity-95"
              >
                <GitPullRequest className="h-3.5 w-3.5 stroke-[2.4]" />
                <span>Submit PR &amp; Claim Payout</span>
              </button>
              <span className="font-mono text-[11px] text-[#B8B2A6]">
                Instant Firecrawl Verification
              </span>
            </>
          ) : (
            /* MAINTAINER STUDIO CONTROLS: Verify/Review PR + Cancel & Refund */
            <>
              <button
                type="button"
                onClick={() => onOpenClaimModal(bounty)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FF6B5B]/45 bg-[#FF6B5B]/15 px-3.5 py-1.5 text-xs font-bold text-[#FF9E8E] transition hover:bg-[#FF6B5B] hover:text-[#0A1128]"
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                <span>Verify PR &amp; Release SOL</span>
              </button>

              {isMaintainerOwner && (
                <button
                  type="button"
                  onClick={handleCancelClick}
                  disabled={cancelling}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F8F6F0]/20 bg-[#060B19] px-3.5 py-1.5 text-xs font-semibold text-[#DFDAD0] transition hover:border-[#FF6B5B] hover:text-[#FF9E8E] disabled:opacity-50"
                >
                  {cancelling ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FF6B5B]" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5 text-[#FF6B5B]" />
                  )}
                  <span>Cancel &amp; Refund SOL</span>
                </button>
              )}
            </>
          )}
        </div>
      )}
    </article>
  );
}
