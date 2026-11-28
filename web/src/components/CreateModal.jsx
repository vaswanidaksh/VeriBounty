import React, { useState, useEffect } from "react";
import { X, Lock, Loader2, ShieldAlert } from "lucide-react";

export default function CreateModal({
  isOpen,
  onClose,
  onCreateBounty,
  oracleHealth,
  connectedWallet,
}) {
  const [repoUrl, setRepoUrl] = useState(
    "https://github.com/vaswanidaksh/VeriBounty"
  );
  const [issueNumber, setIssueNumber] = useState("42");
  const [title, setTitle] = useState(
    "Fix memory leak in RPC WebSocket subscription handler"
  );
  const [description, setDescription] = useState(
    "Ensure closed subscriber channels are pruned immediately and unit tests pass in CI."
  );
  const [bountyId, setBountyId] = useState("gh-issue-42");
  const [rewardSol, setRewardSol] = useState("0.25");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const cleanIssue = String(issueNumber || "1")
      .replace(/[^a-zA-Z0-9-_]/g, "")
      .slice(0, 12);
    const suffix = Math.floor(100 + Math.random() * 900);
    setBountyId(`gh-issue-${cleanIssue || "1"}-${suffix}`.slice(0, 32));
  }, [issueNumber]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onCreateBounty({
        bountyId,
        repoUrl,
        issueNumber,
        title,
        description,
        rewardSol,
      });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to lock bounty escrow on Solana Devnet.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B19]/80 p-3 backdrop-blur-md sm:p-4">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#F8F6F0]/20 bg-[#0A1128] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#F8F6F0]/12 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FF6B5B]/20">
              <Lock className="h-4 w-4 text-[#FF6B5B]" />
            </div>
            <h2 className="text-sm font-bold text-[#F8F6F0]">
              Lock New Bounty Escrow on Solana Devnet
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {!connectedWallet && (
            <div className="flex items-center gap-2 rounded-xl border border-[#FF6B5B]/40 bg-[#FF6B5B]/10 px-3.5 py-2.5 text-xs text-[#FF9E8E]">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Connect your Solana Devnet wallet before locking SOL.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-[#FF6B5B]/50 bg-[#FF6B5B]/15 px-3.5 py-2.5 font-mono text-xs text-[#FF9E8E]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#F8F6F0]">
                GitHub Repository URL
              </label>
              <input
                type="url"
                required
                maxLength={128}
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F8F6F0]">
                Issue #
              </label>
              <input
                type="text"
                required
                value={issueNumber}
                onChange={(e) => setIssueNumber(e.target.value)}
                placeholder="42"
                className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F8F6F0]">
              Issue Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Fix authentication race condition in token refresh"
              className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#F8F6F0]">
              Verification Requirements / Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="PR must reference the issue number and pass CI checks."
              className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#F8F6F0]">
                Unique Bounty ID (PDA Seed, max 32)
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={bountyId}
                onChange={(e) => setBountyId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs text-[#F8F6F0] focus:border-[#FF6B5B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#F8F6F0]">
                Escrow Reward (SOL)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={rewardSol}
                onChange={(e) => setRewardSol(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#F8F6F0]/15 bg-[#060B19] px-3.5 py-2 font-mono text-xs font-bold text-[#FF9E8E] focus:border-[#FF6B5B] focus:outline-none"
              />
            </div>
          </div>

          {/* PDA Seed & Verifier Summary */}
          <div className="rounded-xl border border-[#F8F6F0]/12 bg-[#060B19] p-3.5 font-mono text-[11px] text-[#DFDAD0]">
            <div className="flex items-center justify-between">
              <span className="text-[#B8B2A6]">PDA Seeds:</span>
              <span className="text-[#F8F6F0]">
                [&quot;bounty&quot;, maintainer, &quot;{bountyId}&quot;]
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-[#B8B2A6]">Authorized Verifier:</span>
              <span className="text-[#FF9E8E]">
                {oracleHealth?.oraclePublicKey
                  ? `${oracleHealth.oraclePublicKey.slice(0, 8)}...${oracleHealth.oraclePublicKey.slice(-6)}`
                  : "Oracle Signer"}
              </span>
            </div>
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
              disabled={submitting || !connectedWallet}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-5 py-2.5 text-xs font-extrabold text-[#0A1128] shadow-lg shadow-[#FF6B5B]/25 transition hover:opacity-95 disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Locking SOL in PDA...</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Lock Escrow on Solana ({rewardSol} SOL)</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
