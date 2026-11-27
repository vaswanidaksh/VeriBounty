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
} from "lucide-react";

export default function BountyCard({
  bounty,
  connectedWallet,
  onOpenClaimModal,
  onCancelBounty,
}) {
  const audioRef = useRef(null);
  const [playingAudio, setPlayingAudio] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const isMaintainer =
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

    // Browser Web Speech fallback if ElevenLabs API key was omitted in local test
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
        <span className="inline-flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-400">
          <CheckCircle2 className="h-3 w-3" />
          SETTLED
        </span>
      );
    }
    if (bounty.status === "CANCELLED") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded border border-zinc-700 bg-zinc-800/70 px-2 py-0.5 font-mono text-[11px] font-medium text-zinc-400">
          <XCircle className="h-3 w-3" />
          CANCELLED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-amber-300">
        <Lock className="h-3 w-3" />
        OPEN ESCROW
      </span>
    );
  };

  const activeTxSig =
    bounty.settle_tx_signature || bounty.create_tx_signature || "";

  return (
    <article className="flex flex-col justify-between rounded-lg border border-[#27272A] bg-[#121215] p-5 transition hover:border-zinc-700">
      <div>
        {/* Top Row: Repo Badge, Bounty ID, Status & Reward Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={bounty.repo_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-[#27272A] bg-[#09090B] px-2 py-0.5 font-mono text-xs text-zinc-300 hover:border-zinc-600 hover:text-zinc-100"
            >
              <Github className="h-3.5 w-3.5 text-zinc-400" />
              <span>{repoShort || "github.com/repo"}</span>
              <span className="text-zinc-500">#{bounty.issue_number}</span>
            </a>

            <span className="rounded border border-[#27272A] bg-zinc-900/80 px-2 py-0.5 font-mono text-[11px] text-zinc-400">
              id: {bounty.bounty_id}
            </span>

            {statusBadge()}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-400">
            <span>{Number(bounty.reward_sol).toFixed(2)} SOL</span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="mt-3 text-base font-semibold text-zinc-100">
          {bounty.title}
        </h3>
        {bounty.description && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
            {bounty.description}
          </p>
        )}

        {/* Metadata Grid: PDA, Maintainer, Tx Signature */}
        <div className="mt-4 grid grid-cols-1 gap-2 rounded-md border border-[#27272A] bg-[#09090B] p-3 font-mono text-[11px] text-zinc-400 sm:grid-cols-3">
          <div>
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              BountyEscrow PDA
            </span>
            <a
              href={`https://explorer.solana.com/address/${bounty.pda_address}?cluster=devnet`}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 text-zinc-300 hover:text-emerald-400"
            >
              <span>
                {bounty.pda_address?.slice(0, 6)}...
                {bounty.pda_address?.slice(-6)}
              </span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              Maintainer
            </span>
            <span className="mt-0.5 block text-zinc-300">
              {bounty.maintainer_wallet?.slice(0, 6)}...
              {bounty.maintainer_wallet?.slice(-4)}
              {isMaintainer && (
                <span className="ml-1.5 rounded bg-zinc-800 px-1 py-0.5 text-[10px] text-emerald-400">
                  YOU
                </span>
              )}
            </span>
          </div>

          <div>
            <span className="block text-[10px] uppercase tracking-wider text-zinc-500">
              {bounty.settle_tx_signature ? "Settlement Tx" : "Escrow Lock Tx"}
            </span>
            {activeTxSig ? (
              <a
                href={`https://explorer.solana.com/tx/${activeTxSig}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="mt-0.5 inline-flex items-center gap-1 text-emerald-400 hover:underline"
              >
                <span>
                  {activeTxSig.slice(0, 8)}...{activeTxSig.slice(-6)}
                </span>
                <ExternalLink className="h-3 w-3" />
              </a>
            ) : (
              <span className="mt-0.5 block text-zinc-500">—</span>
            )}
          </div>
        </div>

        {/* Settled Proof Bar */}
        {bounty.status === "SETTLED" && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-emerald-500/20 bg-emerald-500/5 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-300">
              {bounty.winning_pr_url && (
                <a
                  href={bounty.winning_pr_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                >
                  <GitPullRequest className="h-3.5 w-3.5" />
                  <span>Verified PR</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {bounty.contributor_wallet && (
                <span className="text-zinc-400">
                  Paid to:{" "}
                  <span className="text-zinc-200">
                    {bounty.contributor_wallet.slice(0, 4)}...
                    {bounty.contributor_wallet.slice(-4)}
                  </span>
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleAudio}
              className="inline-flex items-center gap-1.5 rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              {playingAudio ? (
                <>
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Stop Briefing</span>
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Play ElevenLabs Briefing</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      {bounty.status === "OPEN" && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#27272A] pt-3.5">
          <button
            type="button"
            onClick={() => onOpenClaimModal(bounty)}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
          >
            <GitPullRequest className="h-3.5 w-3.5 stroke-[2.2]" />
            <span>Submit PR &amp; Claim</span>
          </button>

          {isMaintainer && (
            <button
              type="button"
              onClick={handleCancelClick}
              disabled={cancelling}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-3 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-red-500/40 hover:text-red-400 disabled:opacity-50"
            >
              {cancelling ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Trash2 className="h-3.5 w-3.5" />
              )}
              <span>Cancel &amp; Refund</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
}
