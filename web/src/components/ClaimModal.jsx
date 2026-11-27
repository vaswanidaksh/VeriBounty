import React, { useState, useEffect, useRef } from "react";
import {
  X,
  GitPullRequest,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Volume2,
  Sparkles,
} from "lucide-react";

const VERIFICATION_STEPS = [
  "1. Scraping PR diff & CI context via Firecrawl...",
  "2. Executing trustless SOL release on Solana Devnet...",
  "3. Generating ElevenLabs maintainer audio briefing...",
];

export default function ClaimModal({
  bounty,
  onClose,
  onSubmitPrAndVerify,
  connectedWallet,
}) {
  const [prUrl, setPrUrl] = useState("");
  const [contributorWallet, setContributorWallet] = useState(
    connectedWallet || ""
  );
  const [currentStep, setCurrentStep] = useState(-1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const audioRef = useRef(null);

  useEffect(() => {
    if (connectedWallet) {
      setContributorWallet(connectedWallet);
    }
  }, [connectedWallet]);

  useEffect(() => {
    if (bounty) {
      const baseRepo = (
        bounty.repo_url || "https://github.com/solana-labs/solana"
      ).replace(/\/$/, "");
      setPrUrl(`${baseRepo}/pull/${bounty.issue_number || "42"}`);
      setCurrentStep(-1);
      setError(null);
      setResult(null);
    }
  }, [bounty]);

  if (!bounty) return null;

  const playBriefing = (audioBase64, transcript) => {
    if (audioBase64) {
      try {
        audioRef.current = new Audio(audioBase64);
        audioRef.current.play().catch(() => {});
        return;
      } catch {
        // Fallback below
      }
    }
    if ("speechSynthesis" in window && transcript) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(transcript);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    setSubmitting(true);
    setCurrentStep(0);

    // Step progression timer for visual feedback while Oracle pipeline executes
    const stepTimer1 = setTimeout(() => setCurrentStep(1), 1100);
    const stepTimer2 = setTimeout(() => setCurrentStep(2), 2300);

    try {
      const res = await onSubmitPrAndVerify({
        bounty,
        prUrl,
        contributorWallet,
      });

      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setCurrentStep(3);
      setResult(res);

      // Auto-play ElevenLabs audio confirmation
      playBriefing(res.audioBase64, res.audioTranscript);
    } catch (err) {
      clearTimeout(stepTimer1);
      clearTimeout(stepTimer2);
      setError(err.message || "Verification failed.");
      setCurrentStep(-1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-lg border border-[#27272A] bg-[#121215] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div className="flex items-center gap-2">
            <GitPullRequest className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Verify GitHub PR &amp; Claim Bounty Payout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {/* Target Bounty Summary */}
          <div className="rounded-md border border-[#27272A] bg-[#09090B] p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-zinc-400">
                {bounty.bounty_id} (Issue #{bounty.issue_number})
              </span>
              <span className="font-mono text-xs font-semibold text-emerald-400">
                {Number(bounty.reward_sol).toFixed(2)} SOL Escrowed
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-zinc-200">
              {bounty.title}
            </p>
            <p className="mt-1 font-mono text-[11px] text-zinc-500">
              PDA: {bounty.pda_address}
            </p>
          </div>

          {error && (
            <div className="mt-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2.5 font-mono text-xs text-red-300">
              {error}
            </div>
          )}

          {!result ? (
            <form onSubmit={handleVerify} className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-zinc-300">
                    GitHub Pull Request URL
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = prUrl.split("?")[0];
                      setPrUrl(`${clean}?demo-verified=true`);
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 hover:underline"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Append Demo Bypass Flag</span>
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={prUrl}
                  onChange={(e) => setPrUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo/pull/42"
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300">
                  Contributor Receiving Wallet (Solana Devnet)
                </label>
                <input
                  type="text"
                  required
                  value={contributorWallet}
                  onChange={(e) => setContributorWallet(e.target.value)}
                  placeholder="Connect wallet or paste Base58 Devnet address"
                  className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* 3-Step Live Progress Stepper */}
              <div className="space-y-2 rounded-md border border-[#27272A] bg-[#09090B] p-3">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Autonomous Oracle Settlement Pipeline
                </span>
                {VERIFICATION_STEPS.map((label, idx) => {
                  const isDone = currentStep > idx;
                  const isActive = currentStep === idx;
                  return (
                    <div
                      key={label}
                      className={`flex items-center gap-2.5 font-mono text-xs ${
                        isDone
                          ? "text-emerald-400"
                          : isActive
                          ? "text-zinc-100"
                          : "text-zinc-500"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : isActive ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-emerald-400" />
                      ) : (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-[10px]">
                          {idx + 1}
                        </span>
                      )}
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-[#27272A] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-[#27272A] bg-[#09090B] px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Verifying &amp; Releasing SOL...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Verify &amp; Claim Payout</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            /* Verification & Settlement Receipt */
            <div className="mt-4 space-y-4">
              <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                  <h3 className="text-sm font-semibold">
                    Escrow Released &amp; Settled on Solana Devnet!
                  </h3>
                </div>
                <p className="mt-1.5 text-xs text-zinc-300">
                  {result.firecrawlSummary}
                </p>
                {result.audioTranscript && (
                  <div className="mt-3 rounded border border-[#27272A] bg-[#09090B] p-2.5 font-mono text-[11px] text-zinc-300">
                    &ldquo;{result.audioTranscript}&rdquo;
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    playBriefing(result.audioBase64, result.audioTranscript)
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-200 hover:border-zinc-700"
                >
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                  <span>Replay ElevenLabs Briefing</span>
                </button>

                <a
                  href={result.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 font-mono text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                >
                  <span>Inspect Settlement on Solana Explorer</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="flex justify-end border-t border-[#27272A] pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md border border-[#27272A] bg-[#09090B] px-4 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
