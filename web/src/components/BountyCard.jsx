import React, { useRef, useState } from "react";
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
  Clock,
} from "lucide-react";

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

  const isMaintainerOwner =
    connectedWallet &&
    bounty.maintainer_wallet &&
    connectedWallet === bounty.maintainer_wallet;

  const repoShort = (bounty.repo_url || "")
    .replace(/^https?:\/\/(www\.)?github\.com\//i, "")
    .replace(/\/$/, "");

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
    <article className="group flex flex-col justify-between rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-6 shadow-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-[#FF6B5B]/45">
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
        <h3 className="mt-3.5 text-base font-bold text-[#F8F6F0] group-hover:text-[#FF9E8E] transition-colors">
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

        {/* Settled Proof Bar */}
        {bounty.status === "SETTLED" && (
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#FF6B5B]/30 bg-[#FF6B5B]/10 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#F8F6F0]">
              {bounty.winning_pr_url && (
                <a
                  href={bounty.winning_pr_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#FF9E8E] hover:underline"
                >
                  <GitPullRequest className="h-3.5 w-3.5" />
                  <span>Verified PR</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {bounty.contributor_wallet && (
                <span className="text-[#DFDAD0]">
                  Paid to:{" "}
                  <span className="font-semibold text-[#F8F6F0]">
                    {bounty.contributor_wallet.slice(0, 4)}...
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

      {/* Bottom Action Bar — Strict Role Separation between Maintainer & Contributor */}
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
            /* MAINTAINER ROLE VIEW: Strictly hides Contributor Claim button & shows Maintainer Management controls */
            <>
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#DFDAD0]">
                <Clock className="h-3.5 w-3.5 text-[#FF9E8E]" />
                <span>Awaiting Contributor PR Submission</span>
              </span>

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
