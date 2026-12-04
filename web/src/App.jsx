import React, { useState, useMemo } from "react";
import Sidebar from "./components/Sidebar";
import OnboardingPortal from "./components/OnboardingPortal";
import ArchitectureAnimator from "./components/ArchitectureAnimator";
import MetricsStrip from "./components/MetricsStrip";
import BountyCard from "./components/BountyCard";
import CreateModal from "./components/CreateModal";
import ClaimModal from "./components/ClaimModal";
import WalletModal from "./components/WalletModal";
import LeaderboardView from "./components/LeaderboardView";
import OraclePipelineView from "./components/OraclePipelineView";
import { useVeriBounty } from "./hooks/useVeriBounty";
import {
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Terminal,
  Lock,
  Compass,
  ArrowRight,
} from "lucide-react";

export default function App() {
  const {
    bounties,
    loadingBounties,
    oracleHealth,
    programId,
    connectedWallet,
    activeWalletLabel,
    detectedWallets,
    phantomConnected,
    connectingPhantom,
    connectWalletById,
    disconnectPhantomWallet,
    enableBurnerWallet,
    walletBalanceSol,
    refreshBounties,
    requestDevnetAirdrop,
    createBounty,
    cancelBounty,
    submitPrAndVerify,
  } = useVeriBounty();

  // Onboarding Portal vs Dedicated Multi-Page Role Workspace
  const [selectedRole, setSelectedRole] = useState(null); // null -> shows OnboardingPortal; "MAINTAINER" | "CONTRIBUTOR"
  const [activePage, setActivePage] = useState("WORKSPACE"); // "OVERVIEW" | "WORKSPACE" | "ORACLE" | "LEADERBOARD"
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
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
        message: res.note || "Airdropped 1.00 SOL on Solana Devnet!",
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

  const handleConnectPhantom = () => {
    setIsWalletModalOpen(true);
  };

  const handleConnectWalletProvider = async (walletId) => {
    const addr = await connectWalletById(walletId);
    showToast({
      type: "success",
      message: `Connected wallet (${addr.slice(0, 4)}...${addr.slice(
        -4
      )}) on Solana Devnet!`,
    });
  };

  const handleCreateBounty = async (formData) => {
    const res = await createBounty(formData);
    showToast({
      type: "success",
      message: `Locked ${
        formData.rewardSol
      } SOL in BountyEscrow PDA (${res.pdaAddress.slice(0, 6)}...)`,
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
      if (selectedRole === "CONTRIBUTOR" && b.status === "CANCELLED") {
        return false;
      }
      return true;
    });
  }, [bounties, statusFilter, selectedRole]);

  const handleEnterRole = (role) => {
    setSelectedRole(role);
    setActivePage("WORKSPACE");
    setStatusFilter(role === "CONTRIBUTOR" ? "OPEN" : "ALL");
  };

  const handleSwitchRole = () => {
    const nextRole =
      selectedRole === "MAINTAINER" ? "CONTRIBUTOR" : "MAINTAINER";
    setSelectedRole(nextRole);
    setStatusFilter(nextRole === "CONTRIBUTOR" ? "OPEN" : "ALL");
    showToast({
      type: "success",
      message: `Switched workspace to ${
        nextRole === "MAINTAINER"
          ? "Maintainer Escrow Studio"
          : "Contributor Bounty Hub"
      }.`,
    });
  };

  return (
    <div className="min-h-screen text-[#F8F6F0]">
      {/* Toast Notification Bar */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 z-50 max-w-md rounded-2xl border border-[#FF6B5B]/45 bg-[#0A1128] p-4 shadow-2xl sm:bottom-5 sm:left-auto sm:right-5">
          <div className="flex items-start gap-3">
            {toast.type === "error" ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-[#FF6B5B]" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#FF6B5B]" />
            )}
            <div className="text-xs">
              <p className="font-bold text-[#F8F6F0]">{toast.message}</p>
              {toast.explorerUrl && (
                <a
                  href={toast.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1.5 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#FF9E8E] hover:underline"
                >
                  <span>View Transaction on Solana Explorer</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {!selectedRole ? (
        <OnboardingPortal
          connectedWallet={connectedWallet}
          phantomConnected={phantomConnected}
          connectingPhantom={connectingPhantom}
          onConnectPhantom={handleConnectPhantom}
          onDisconnectWallet={() => {
            disconnectPhantomWallet();
            showToast({
              type: "success",
              message: "Wallet disconnected. Connect Phantom or activate Sandbox Wallet anytime.",
            });
          }}
          onUseInstantWallet={() => {
            enableBurnerWallet();
            showToast({
              type: "success",
              message: "Instant Devnet Sandbox Wallet active! Select your role card.",
            });
          }}
          walletBalanceSol={walletBalanceSol}
          onRequestAirdrop={handleAirdrop}
          onSelectRole={handleEnterRole}
          programId={programId}
          oracleHealth={oracleHealth}
          bounties={bounties}
        />
      ) : (
        <div className="flex min-h-screen flex-col lg:h-screen lg:flex-row lg:overflow-hidden">
          {/* Multi-Page Role-Aware Sidebar */}
          <Sidebar
            activeRole={selectedRole}
            activePage={activePage}
            onSelectPage={setActivePage}
            onSwitchRole={handleSwitchRole}
            onReturnToPortal={() => setSelectedRole(null)}
            onOpenCreateModal={() => setIsCreateOpen(true)}
            onRequestAirdrop={handleAirdrop}
            connectedWallet={connectedWallet}
            phantomConnected={phantomConnected}
            connectingPhantom={connectingPhantom}
            onConnectPhantom={handleConnectPhantom}
            onDisconnectPhantom={disconnectPhantomWallet}
            walletBalanceSol={walletBalanceSol}
            bounties={bounties}
          />

          {/* Main Multi-Page Content Workspace */}
          <main className="flex-1 space-y-6 p-5 sm:p-8 lg:h-screen lg:overflow-y-auto">
            {/* Page Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F8F6F0]/10 pb-5">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-[#FF6B5B]/40 bg-[#FF6B5B]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FF9E8E]">
                    {selectedRole === "MAINTAINER"
                      ? "MAINTAINER WORKSPACE"
                      : "CONTRIBUTOR WORKSPACE"}
                  </span>
                  <span className="font-mono text-xs text-[#B8B2A6]">
                    // {activePage}
                  </span>
                </div>
                <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#F8F6F0]">
                  {activePage === "OVERVIEW" &&
                    "Protocol Overview & Live Escrow Architecture"}
                  {activePage === "WORKSPACE" &&
                    (selectedRole === "MAINTAINER"
                      ? "Maintainer Escrow Studio"
                      : "Contributor Bounty Hub")}
                  {activePage === "ORACLE" &&
                    "Autonomous Oracle Verification Pipeline"}
                  {activePage === "LEADERBOARD" &&
                    "Verified Open-Source Contributor Leaderboard"}
                </h1>
              </div>

              <div className="flex items-center gap-2.5">
                {selectedRole === "MAINTAINER" && (
                  <button
                    type="button"
                    onClick={() => setIsCreateOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-4 py-2.5 text-xs font-extrabold text-[#0A1128] shadow-lg shadow-[#FF6B5B]/20 transition hover:opacity-95"
                  >
                    <Plus className="h-4 w-4 stroke-[2.5]" />
                    <span>Lock New Bounty Escrow</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={refreshBounties}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F8F6F0]/15 bg-[#111B3A] px-3.5 py-2.5 font-mono text-xs text-[#F8F6F0] transition hover:border-[#FF6B5B]/50"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 text-[#FF6B5B] ${
                      loadingBounties ? "animate-spin" : ""
                    }`}
                  />
                  <span>Sync Devnet</span>
                </button>
              </div>
            </div>

            {/* Always visible Metrics Strip */}
            <MetricsStrip
              bounties={bounties}
              programId={programId}
              oracleHealth={oracleHealth}
            />

            {/* PAGE 1: OVERVIEW & LIVE MOTION ARCHITECTURE */}
            {activePage === "OVERVIEW" && (
              <div className="space-y-6 animate-float-up">
                <ArchitectureAnimator
                  programId={programId}
                  oracleHealth={oracleHealth}
                />

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#F8F6F0]/15 bg-navy-card p-6">
                  <div className="flex items-center gap-3">
                    {selectedRole === "MAINTAINER" ? (
                      <Lock className="h-6 w-6 text-[#FF6B5B]" />
                    ) : (
                      <Compass className="h-6 w-6 text-[#FF6B5B]" />
                    )}
                    <div>
                      <h3 className="text-base font-bold text-[#F8F6F0]">
                        {selectedRole === "MAINTAINER"
                          ? "Ready to deploy a new Solana bug bounty?"
                          : "Ready to verify a Pull Request and claim SOL?"}
                      </h3>
                      <p className="text-xs text-[#DFDAD0]">
                        {selectedRole === "MAINTAINER"
                          ? "Open Maintainer Studio to lock native SOL in a BountyEscrow PDA and review ElevenLabs voice briefings."
                          : "Open Contributor Bounty Hub to browse active SOL escrows and submit a GitHub PR URL."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActivePage("WORKSPACE")}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-4 py-2.5 text-xs font-extrabold text-[#0A1128]"
                  >
                    <span>
                      Go to{" "}
                      {selectedRole === "MAINTAINER"
                        ? "Maintainer Studio"
                        : "Contributor Hub"}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* PAGE 2: ROLE WORKSPACE (MAINTAINER STUDIO OR CONTRIBUTOR HUB) */}
            {activePage === "WORKSPACE" && (
              <div className="space-y-5 animate-float-up">
                {/* Filter Tabs */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {["ALL", "OPEN", "SETTLED"].map((tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setStatusFilter(tab)}
                        className={`rounded-xl px-4 py-2 font-mono text-xs font-bold transition ${
                          statusFilter === tab
                            ? "bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] text-[#0A1128] shadow-md shadow-[#FF6B5B]/20"
                            : "border border-[#F8F6F0]/15 bg-[#111B3A]/80 text-[#DFDAD0] hover:border-[#F8F6F0]/35"
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>

                  <span className="font-mono text-xs text-[#B8B2A6]">
                    {selectedRole === "MAINTAINER"
                      ? "Maintainer Mode: Create, play ElevenLabs briefings & refund unclaimed escrows"
                      : "Contributor Mode: Browse active escrows & submit GitHub PRs for instant payout"}
                  </span>
                </div>

                {filteredBounties.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#F8F6F0]/20 bg-navy-card p-12 text-center">
                    <Terminal className="mx-auto h-8 w-8 text-[#FF6B5B]" />
                    <h3 className="mt-3 text-sm font-bold text-[#F8F6F0]">
                      No bounties matching current filter
                    </h3>
                    <p className="mx-auto mt-1 max-w-md text-xs text-[#DFDAD0]">
                      {selectedRole === "MAINTAINER"
                        ? "Lock SOL into a BountyEscrow PDA to publish an autonomous open-source bounty."
                        : "Switch the filter to ALL or switch to Maintainer Role in the sidebar to lock a new bounty escrow."}
                    </p>
                    {selectedRole === "MAINTAINER" && (
                      <button
                        type="button"
                        onClick={() => setIsCreateOpen(true)}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#FF6B5B] to-[#FF8E72] px-5 py-2.5 text-xs font-extrabold text-[#0A1128]"
                      >
                        <Plus className="h-4 w-4 stroke-[2.5]" />
                        <span>Lock First Bounty Escrow</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                    {filteredBounties.map((bounty) => (
                      <BountyCard
                        key={bounty.id || bounty.bounty_id}
                        bounty={bounty}
                        connectedWallet={connectedWallet}
                        activeRole={selectedRole}
                        onOpenClaimModal={(b) => setSelectedBountyForClaim(b)}
                        onCancelBounty={handleCancelBounty}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PAGE 3: ORACLE PIPELINE INSPECTOR */}
            {activePage === "ORACLE" && (
              <div className="animate-float-up">
                <OraclePipelineView
                  bounties={bounties}
                  programId={programId}
                  oracleHealth={oracleHealth}
                />
              </div>
            )}

            {/* PAGE 4: CONTRIBUTOR LEADERBOARD */}
            {activePage === "LEADERBOARD" && (
              <div className="animate-float-up">
                <LeaderboardView
                  bounties={bounties}
                  connectedWallet={connectedWallet}
                  onSwitchToOpen={() => {
                    setActivePage("WORKSPACE");
                    setStatusFilter("OPEN");
                  }}
                />
              </div>
            )}
          </main>
        </div>
      )}

      {/* Create Bounty Modal (Maintainer Only) */}
      <CreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreateBounty={handleCreateBounty}
        oracleHealth={oracleHealth}
        connectedWallet={connectedWallet}
      />

      {/* Verify & Claim Modal (Contributor Only) */}
      <ClaimModal
        bounty={selectedBountyForClaim}
        onClose={() => setSelectedBountyForClaim(null)}
        onSubmitPrAndVerify={handleVerifyPr}
        connectedWallet={connectedWallet}
      />
      {/* Multi-Wallet Connection Modal (Phantom, MetaMask, Solflare, Backpack, OKX, Coinbase, Sandbox) */}
      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        detectedWallets={detectedWallets}
        onConnectWalletProvider={handleConnectWalletProvider}
      />
    </div>
  );
}
