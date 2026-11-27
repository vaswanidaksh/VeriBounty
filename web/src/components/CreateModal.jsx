import React, { useState, useEffect } from "react";
import { X, Lock, Loader2, ShieldAlert } from "lucide-react";

export default function CreateModal({
  isOpen,
  onClose,
  onCreateBounty,
  oracleHealth,
  connectedWallet,
}) {
  const [repoUrl, setRepoUrl] = useState("https://github.com/solana-labs/solana");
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

  // Auto-slugify bountyId when issueNumber changes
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-lg border border-[#27272A] bg-[#121215] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#27272A] px-5 py-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-emerald-400" />
            <h2 className="text-sm font-semibold text-zinc-100">
              Lock New Bounty Escrow on Solana Devnet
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {!connectedWallet && (
            <div className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>
                Connect your Phantom or Solflare wallet on Devnet before locking
                SOL.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 font-mono text-xs text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-zinc-300">
                GitHub Repository URL
              </label>
              <input
                type="url"
                required
                maxLength={128}
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/owner/repo"
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Issue #
              </label>
              <input
                type="text"
                required
                value={issueNumber}
                onChange={(e) => setIssueNumber(e.target.value)}
                placeholder="42"
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Issue Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Fix authentication race condition in token refresh"
              className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300">
              Verification Requirements / Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="PR must reference the issue number and pass CI checks."
              className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Unique Bounty ID (PDA Seed, max 32)
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={bountyId}
                onChange={(e) => setBountyId(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300">
                Escrow Reward (SOL)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={rewardSol}
                onChange={(e) => setRewardSol(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#27272A] bg-[#09090B] px-3 py-2 font-mono text-xs text-emerald-400 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* PDA Seed & Verifier Summary */}
          <div className="rounded-md border border-[#27272A] bg-[#09090B] p-3 font-mono text-[11px] text-zinc-400">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500">PDA Seeds:</span>
              <span className="text-zinc-300">
                [&quot;bounty&quot;, maintainer, &quot;{bountyId}&quot;]
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-zinc-500">Authorized Verifier:</span>
              <span className="text-emerald-400">
                {oracleHealth?.oraclePublicKey
                  ? `${oracleHealth.oraclePublicKey.slice(0, 8)}...${oracleHealth.oraclePublicKey.slice(-6)}`
                  : "Oracle Signer"}
              </span>
            </div>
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
              disabled={submitting || !connectedWallet}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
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
