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
      if (bounty.prefilledPrUrl) {
        setPrUrl(bounty.prefilledPrUrl);
      } else {
        const baseRepo = (
          bounty.repo_url || "https://github.com/vaswanidaksh/VeriBounty"
        ).replace(/\/$/, "");
        setPrUrl(`${baseRepo}/pull/${bounty.issue_number || "1"}`);
      }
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B19]/80 p-3 backdrop-blur-md sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#F8F6F0]/20 bg-[#0A1128] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#F8F6F0]/12 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF6B5B]/20">
              <GitPullRequest className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <h2 className="text-sm font-bold text-[#F8F6F0]">
              Verify GitHub PR &amp; Claim Bounty Payout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#B8B2A6] hover:bg-[#111B3A] hover:text-[#F8F6F0]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Target Bounty Summary */}
          <div className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] p-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-[#DFDAD0]">
                {bounty.bounty_id} (Issue #{bounty.issue_number})
              </span>
              <span className="rounded-lg bg-[#FF6B5B]/20 px-2.5 py-0.5 font-mono text-xs font-extrabold text-[#FF9E8E]">
                {Number(bounty.reward_sol).toFixed(2)} SOL Escrowed
              </span>
            </div>
            <p className="mt-1.5 text-xs font-bold text-[#F8F6F0]">
              {bounty.title}
            </p>
            <p className="mt-1 break-all font-mono text-[11px] text-[#B8B2A6]">
              PDA: {bounty.pda_address}
            </p>
          </div>

          {error && (
            <div className="mt-4 rounded-xl border border-[#FF6B5B]/50 bg-[#FF6B5B]/15 px-3.5 py-2.5 font-mono text-xs text-[#FF9E8E]">
              {error}
            </div>
          )}

          {!result ? (
            <form onSubmit={handleVerify} className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#F8F6F0]">
                    GitHub Pull Request URL
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const clean = prUrl.split("?")[0];
                      setPrUrl(`${clean}?demo-verified=true`);
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF9E8E] hover:underline"
                  >
                    <Sparkles className="h-3 w-3 text-[#FF6B5B]" />
                    <span>Append Demo Bypass Flag</span>
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={prUrl}
                  onChange={(e) => setPrUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo/pull/42"
                  className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#F8F6F0]">
                  Contributor Receiving Wallet (Solana Devnet)
                </label>
                <input
                  type="text"
                  required
                  value={contributorWallet}
                  onChange={(e) => setContributorWallet(e.target.value)}
                  placeholder="Connect wallet or paste Base58 Devnet address"
                  className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
                />
              </div>

              {/* 3-Step Live Progress Stepper */}
              <div className="space-y-2.5 rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] p-4">
                <span className="block font-mono text-[10px] uppercase tracking-wider text-[#B8B2A6]">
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
                          ? "text-[#FF9E8E]"
                          : isActive
                          ? "text-[#F8F6F0]"
                          : "text-[#B8B2A6]"
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FF6B5B]" />
                      ) : isActive ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#FF6B5B]" />
                      ) : (
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#F8F6F0]/25 text-[10px]">
                          {idx + 1}
                        </span>
                      )}
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#F8F6F0]/10 pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-4 py-2.5 text-xs font-semibold text-[#DFDAD0] hover:bg-[#111B3A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-5 py-2.5 text-xs font-extrabold text-[#0A1128] shadow-lg shadow-[#FF6B5B]/25 transition hover:opacity-95 disabled:opacity-50"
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
              <div className="rounded-xl border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 p-4">
                <div className="flex items-center gap-2 text-[#FF9E8E]">
                  <CheckCircle2 className="h-5 w-5 text-[#FF6B5B]" />
                  <h3 className="text-sm font-bold text-[#F8F6F0]">
                    Escrow Released &amp; Settled on Solana Devnet!
                  </h3>
                </div>
                <p className="mt-1.5 text-xs text-[#DFDAD0]">
                  {result.firecrawlSummary}
                </p>
                {result.audioTranscript && (
                  <div className="mt-3 rounded-lg border border-[#F8F6F0]/15 bg-[#060B19] p-3 font-mono text-[11px] text-[#F8F6F0]">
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
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs text-[#F8F6F0] hover:border-[#FF6B5B]/50"
                >
                  <Volume2 className="h-4 w-4 text-[#FF6B5B]" />
                  <span>Replay ElevenLabs Briefing</span>
                </button>

                <a
                  href={result.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-4 py-2 font-mono text-xs font-extrabold text-[#0A1128] hover:opacity-95"
                >
                  <span>Inspect Settlement on Solana Explorer</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              <div className="flex justify-end border-t border-[#F8F6F0]/10 pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-4 py-2 text-xs font-semibold text-[#DFDAD0] hover:bg-[#111B3A]"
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
