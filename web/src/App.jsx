import React, { useState, useMemo } from "react";
import Navbar from "./components/Navbar";
import MetricsStrip from "./components/MetricsStrip";
import BountyCard from "./components/BountyCard";
import CreateModal from "./components/CreateModal";
import ClaimModal from "./components/ClaimModal";
import LeaderboardView from "./components/LeaderboardView";
import { useVeriBounty } from "./hooks/useVeriBounty";
import {
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Terminal,
  Trophy,
} from "lucide-react";

export default function App() {
  const {
    bounties,
    loadingBounties,
    oracleHealth,
    programId,
    connectedWallet,
    phantomConnected,
    connectingPhantom,
    connectPhantomWallet,
    disconnectPhantomWallet,
    walletBalanceSol,
    refreshBounties,
    requestDevnetAirdrop,
    createBounty,
    cancelBounty,
    submitPrAndVerify,
  } = useVeriBounty();

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [activeRole, setActiveRole] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedBountyForClaim, setSelectedBountyForClaim] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (payload) => {
    setToast(payload);
    setTimeout(() => {
      setToast((curr) => (curr === payload ? null : curr));
    }, 8000);
  };

  const handleAirdrop = async () => {
    try {
      const res = await requestDevnetAirdrop();
      showToast({
        type: "success",
        message:
          res.note || "Airdropped 1.00 SOL on Solana Devnet!",
        explorerUrl: res.explorerUrl,
      });
    } catch (err) {
      showToast({
        type: "error",
        message:
          err.message ||
          "Devnet airdrop failed (rate limit or wallet disconnected).",
      });
    }
  };

  const handleCreateBounty = async (formData) => {
    const res = await createBounty(formData);
    showToast({
      type: "success",
      message: `Locked ${formData.rewardSol} SOL in BountyEscrow PDA (${res.pdaAddress.slice(0, 6)}...)`,
      explorerUrl: res.explorerUrl,
    });
    return res;
  };

  const handleCancelBounty = async (bounty) => {
    try {
      const res = await cancelBounty(bounty);
      showToast({
        type: "success",
        message: `Cancelled ${bounty.bounty_id} & refunded ${bounty.reward_sol} SOL + PDA rent.`,
        explorerUrl: res.explorerUrl,
      });
    } catch (err) {
      showToast({
        type: "error",
        message: err.message || "Failed to cancel bounty.",
      });
    }
  };

  const handleVerifyPr = async (payload) => {
    const res = await submitPrAndVerify(payload);
    showToast({
      type: "success",
      message: `PR verified via Firecrawl! Released ${payload.bounty.reward_sol} SOL to contributor.`,
      explorerUrl: res.explorerUrl,
    });
    return res;
  };

  const filteredBounties = useMemo(() => {
    return bounties.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) {
        return false;
      }
      if (
        activeRole === "MAINTAINER" &&
        connectedWallet &&
        b.maintainer_wallet &&
        b.maintainer_wallet !== connectedWallet
      ) {
        return false;
      }
      if (activeRole === "CONTRIBUTOR" && b.status === "CANCELLED") {
        return false;
      }
      return true;
    });
  }, [bounties, statusFilter, activeRole, connectedWallet]);

  const handleConnectPhantom = async () => {
    try {
      const addr = await connectPhantomWallet();
      showToast({
        type: "success",
        message: `Connected Phantom Wallet (${addr.slice(0, 4)}...${addr.slice(-4)}) on Solana Devnet!`,
      });
    } catch (err) {
      showToast({
        type: "error",
        message: err.message || "Could not connect to Phantom Wallet.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      <Navbar
        onOpenCreateModal={() => setIsCreateOpen(true)}
        onRequestAirdrop={handleAirdrop}
        oracleHealth={oracleHealth}
        activeRole={activeRole}
        onRoleChange={setActiveRole}
        connectedWallet={connectedWallet}
        phantomConnected={phantomConnected}
        connectingPhantom={connectingPhantom}
        onConnectPhantom={handleConnectPhantom}
        onDisconnectPhantom={disconnectPhantomWallet}
        walletBalanceSol={walletBalanceSol}
      />

      {/* Toast Notification Bar */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md rounded-lg border border-[#27272A] bg-[#121215] p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            {toast.type === "error" ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
            )}
            <div className="text-xs">
              <p className="font-medium text-zinc-100">{toast.message}</p>
              {toast.explorerUrl && (
                <a
                  href={toast.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400 hover:underline"
                >
                  <span>View Transaction on Solana Explorer</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {/* Metrics Strip */}
        <MetricsStrip
          bounties={bounties}
          programId={programId}
          oracleHealth={oracleHealth}
        />

        {/* Filter & Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#27272A] pb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {["ALL", "OPEN", "SETTLED"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition ${
                  statusFilter === tab
                    ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                    : "border border-[#27272A] bg-[#121215] text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {tab}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setStatusFilter("LEADERBOARD")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-mono text-xs font-medium transition ${
                statusFilter === "LEADERBOARD"
                  ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                  : "border border-[#27272A] bg-[#121215] text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <Trophy className="h-3.5 w-3.5 text-emerald-400" />
              <span>LEADERBOARD</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshBounties}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#27272A] bg-[#121215] px-3 py-1.5 font-mono text-xs text-zinc-300 hover:border-zinc-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingBounties ? "animate-spin" : ""}`}
              />
              <span>Refresh Board</span>
            </button>
          </div>
        </div>

        {/* Bounty Board Grid or Contributor Leaderboard View */}
        {statusFilter === "LEADERBOARD" ? (
          <LeaderboardView
            bounties={bounties}
            connectedWallet={connectedWallet}
            onSwitchToOpen={() => setStatusFilter("OPEN")}
          />
        ) : filteredBounties.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#27272A] bg-[#121215]/50 p-12 text-center">
            <Terminal className="mx-auto h-8 w-8 text-zinc-500" />
            <h3 className="mt-3 text-sm font-semibold text-zinc-200">
              No bounties found matching current filter
            </h3>
            <p className="mx-auto mt-1 max-w-md text-xs text-zinc-400">
              Connect your Solana Devnet wallet and lock SOL into a BountyEscrow
              PDA to create the first autonomous open-source bug bounty.
            </p>
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Create First Bounty Escrow</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredBounties.map((bounty) => (
              <BountyCard
                key={bounty.id || bounty.bounty_id}
                bounty={bounty}
                connectedWallet={connectedWallet}
                onOpenClaimModal={(b) => setSelectedBountyForClaim(b)}
                onCancelBounty={handleCancelBounty}
              />
            ))}
          </div>
        )}
      </main>

      {/* Create Bounty Modal */}
      <CreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreateBounty={handleCreateBounty}
        oracleHealth={oracleHealth}
        connectedWallet={connectedWallet}
      />

      {/* Verify & Claim Modal */}
      <ClaimModal
        bounty={selectedBountyForClaim}
        onClose={() => setSelectedBountyForClaim(null)}
        onSubmitPrAndVerify={handleVerifyPr}
        connectedWallet={connectedWallet}
      />
    </div>
  );
}
