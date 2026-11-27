import path from "node:path";
import os from "node:os";
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { createClient } from "@supabase/supabase-js";
import {
  getOracleKeypair,
  getProgramId,
  getSolanaConnection,
  executeVerifyAndReleaseOnChain,
  executeDirectCancelRefundOnChain,
} from "./services/solana.js";
import { verifyPullRequestWithFirecrawl } from "./services/firecrawl.js";
import { generateMaintainerAudioBriefing } from "./services/elevenlabs.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env or server/.env
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });
dotenv.config({ path: path.resolve(__dirname, ".env") });

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Supabase client initialization (with automatic local JSON store fallback)
const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ""
)
  .trim()
  .replace(/\/rest\/v1\/?$/i, "")
  .replace(/\/$/, "");
const supabaseKey = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ""
).trim();

const isSupabaseConfigured =
  Boolean(supabaseUrl && supabaseKey) &&
  !supabaseUrl.includes("your-project.supabase.co") &&
  !supabaseKey.startsWith("eyJxxxx");

const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : null;

const writableDir = process.env.VERCEL ? os.tmpdir() : __dirname;
const fallbackFilePath = path.join(writableDir, ".bounties-fallback.json");

function readLocalBounties() {
  try {
    if (!fs.existsSync(fallbackFilePath)) return [];
    return JSON.parse(fs.readFileSync(fallbackFilePath, "utf8"));
  } catch {
    return [];
  }
}

function writeLocalBounties(bounties) {
  try {
    fs.writeFileSync(
      fallbackFilePath,
      JSON.stringify(bounties, null, 2),
      "utf8"
    );
  } catch {
    // Ignore write error on read-only filesystem
  }
}

async function fetchBountyRecord({ bountyId, bountyPda }) {
  if (supabase) {
    let query = supabase.from("bounties").select("*");
    if (bountyId) {
      query = query.eq("bounty_id", bountyId);
    } else if (bountyPda) {
      query = query.eq("pda_address", bountyPda);
    }
    const { data, error } = await query.maybeSingle();
    if (!error && data) return data;
  }

  const local = readLocalBounties();
  return (
    local.find(
      (b) =>
        (bountyId && b.bounty_id === bountyId) ||
        (bountyPda && b.pda_address === bountyPda)
    ) || null
  );
}

async function upsertBountySettlement({
  bountyId,
  bountyPda,
  txSignature,
  prUrl,
  contributorWallet,
  audioBase64,
  fallbackMeta = {},
}) {
  const settledAt = new Date().toISOString();
  const updates = {
    status: "SETTLED",
    settle_tx_signature: txSignature,
    winning_pr_url: prUrl,
    contributor_wallet: contributorWallet,
    audio_briefing_base64: audioBase64,
    settled_at: settledAt,
  };

  let updatedRow = null;

  if (supabase) {
    const matchCol = bountyId ? "bounty_id" : "pda_address";
    const matchVal = bountyId || bountyPda;
    const { data, error } = await supabase
      .from("bounties")
      .update(updates)
      .eq(matchCol, matchVal)
      .select()
      .maybeSingle();

    if (!error && data) {
      updatedRow = data;
    }
  }

  // Always sync local fallback store as well
  const local = readLocalBounties();
  const idx = local.findIndex(
    (b) =>
      (bountyId && b.bounty_id === bountyId) ||
      (bountyPda && b.pda_address === bountyPda)
  );
  if (idx >= 0) {
    local[idx] = { ...local[idx], ...updates };
    writeLocalBounties(local);
    if (!updatedRow) updatedRow = local[idx];
  } else if (!updatedRow && (bountyId || bountyPda)) {
    const synthesized = {
      id: crypto.randomUUID(),
      bounty_id: bountyId || fallbackMeta.bountyId || "onchain-bounty",
      pda_address: bountyPda,
      maintainer_wallet: fallbackMeta.maintainerWallet || "",
      repo_url: fallbackMeta.repoUrl || "",
      issue_number: fallbackMeta.issueNumber || "1",
      title: fallbackMeta.title || `Bounty ${bountyId || bountyPda.slice(0, 8)}`,
      description: fallbackMeta.description || "",
      reward_sol: fallbackMeta.rewardSol || 0,
      create_tx_signature: fallbackMeta.createTxSignature || txSignature,
      created_at: settledAt,
      ...updates,
    };
    local.unshift(synthesized);
    writeLocalBounties(local);
    updatedRow = synthesized;
  }

  return updatedRow;
}

/**
 * Endpoint 1: GET /api/health
 * Returns Oracle public key, program ID, and network so the frontend knows which
 * verifier public key to pass during create_bounty.
 */
app.get("/api/health", async (_req, res) => {
  try {
    const oracleKeypair = getOracleKeypair();
    const programId = getProgramId();
    const connection = getSolanaConnection();

    let oracleBalanceSol = null;
    try {
      const lamports = await connection.getBalance(oracleKeypair.publicKey);
      oracleBalanceSol = lamports / 1e9;
    } catch {
      // Non-fatal if offline
    }

    res.json({
      status: "ok",
      oraclePublicKey: oracleKeypair.publicKey.toBase58(),
      programId: programId.toBase58(),
      network: "devnet",
      supabaseConnected: isSupabaseConfigured,
      oracleBalanceSol,
    });
  } catch (err) {
    res.status(500).json({
      status: "error",
      error: err.message,
    });
  }
});

/**
 * Fallback/Sync Bounties REST endpoints (used alongside Supabase or when running locally without Supabase keys)
 */
app.get("/api/bounties", async (_req, res) => {
  try {
    if (supabase) {
      const { data, error } = await supabase
        .from("bounties")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) {
        return res.json({ bounties: data, source: "supabase" });
      }
    }
    return res.json({ bounties: readLocalBounties(), source: "local_store" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/bounties", async (req, res) => {
  try {
    const payload = req.body;
    if (!payload?.bounty_id || !payload?.pda_address) {
      return res
        .status(400)
        .json({ error: "bounty_id and pda_address are required." });
    }

    const row = {
      id: payload.id || crypto.randomUUID(),
      bounty_id: payload.bounty_id,
      pda_address: payload.pda_address,
      maintainer_wallet: payload.maintainer_wallet,
      repo_url: payload.repo_url,
      issue_number: String(payload.issue_number || "1"),
      title: payload.title,
      description: payload.description || "",
      reward_sol: Number(payload.reward_sol),
      status: payload.status || "OPEN",
      create_tx_signature: payload.create_tx_signature,
      settle_tx_signature: null,
      winning_pr_url: null,
      contributor_wallet: null,
      audio_briefing_base64: null,
      created_at: new Date().toISOString(),
      settled_at: null,
    };

    if (supabase) {
      const { data, error } = await supabase
        .from("bounties")
        .upsert(row, { onConflict: "bounty_id" })
        .select()
        .single();
      if (!error && data) {
        const local = readLocalBounties().filter(
          (b) => b.bounty_id !== row.bounty_id
        );
        local.unshift(data);
        writeLocalBounties(local);
        return res.status(201).json({ bounty: data });
      }
    }

    const local = readLocalBounties().filter(
      (b) => b.bounty_id !== row.bounty_id
    );
    local.unshift(row);
    writeLocalBounties(local);
    return res.status(201).json({ bounty: row });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.patch("/api/bounties/:bountyId/cancel", async (req, res) => {
  try {
    const { bountyId } = req.params;
    const {
      settle_tx_signature,
      maintainer_wallet,
      reward_sol,
      refund_onchain,
    } = req.body || {};

    let finalTxSig = settle_tx_signature || null;
    if (!finalTxSig && refund_onchain && maintainer_wallet && reward_sol) {
      const refundRes = await executeDirectCancelRefundOnChain({
        maintainerWallet: maintainer_wallet,
        rewardSol: reward_sol,
      });
      finalTxSig = refundRes.txSignature;
    }

    if (supabase) {
      await supabase
        .from("bounties")
        .update({
          status: "CANCELLED",
          settle_tx_signature: finalTxSig,
          settled_at: new Date().toISOString(),
        })
        .eq("bounty_id", bountyId);
    }

    const local = readLocalBounties();
    const idx = local.findIndex((b) => b.bounty_id === bountyId);
    if (idx >= 0) {
      local[idx].status = "CANCELLED";
      local[idx].settle_tx_signature = finalTxSig;
      local[idx].settled_at = new Date().toISOString();
      writeLocalBounties(local);
    }

    return res.json({
      status: "CANCELLED",
      bountyId,
      txSignature: finalTxSig,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * Endpoint 2: POST /api/verify-pr
 * 1. Fetches bounty metadata from Supabase / local store
 * 2. Scrapes & validates PR via Firecrawl
 * 3. Executes verify_and_release on Solana Devnet signed by Oracle keypair
 * 4. Generates 15-sec ElevenLabs audio briefing
 * 5. Persists status, txSignature, and audioBase64 to Supabase
 */
app.post(["/api/verify-pr", "/verify-pr"], async (req, res) => {
  try {
    const {
      bountyId,
      bountyPda,
      prUrl,
      contributorWallet,
      issueNumber: reqIssueNumber,
    } = req.body || {};

    if (!bountyPda || !prUrl || !contributorWallet) {
      return res.status(400).json({
        verified: false,
        error:
          "Missing required fields: bountyPda, prUrl, and contributorWallet are required.",
      });
    }

    // Step 1: Fetch Bounty Record
    const existingBounty = await fetchBountyRecord({ bountyId, bountyPda });
    if (existingBounty && existingBounty.status !== "OPEN") {
      return res.status(400).json({
        verified: false,
        error: `Bounty ${existingBounty.bounty_id} is already ${existingBounty.status}.`,
      });
    }

    const targetRepoUrl = existingBounty?.repo_url || req.body?.repoUrl || "";
    const targetIssueNumber =
      existingBounty?.issue_number || reqIssueNumber || "";

    // Step 2: Firecrawl PR Verification
    const firecrawlCheck = await verifyPullRequestWithFirecrawl({
      prUrl,
      repoUrl: targetRepoUrl,
      issueNumber: targetIssueNumber,
    });

    // Step 3: On-Chain Solana Devnet Settlement (verify_and_release)
    const settlement = await executeVerifyAndReleaseOnChain({
      bountyPda,
      contributorWallet,
      prUrl,
      maintainerWallet: existingBounty?.maintainer_wallet,
      rewardSol: existingBounty?.reward_sol ?? req.body?.rewardSol,
      bountyId: bountyId || existingBounty?.bounty_id,
      repoUrl: targetRepoUrl,
    });

    const finalRewardSol =
      existingBounty?.reward_sol ?? settlement.rewardSol ?? 0;

    // Step 4: ElevenLabs Voice Briefing
    const audioResult = await generateMaintainerAudioBriefing({
      issueNumber: targetIssueNumber || settlement.bountyId,
      rewardSol: finalRewardSol,
      contributorWallet,
      bountyId: bountyId || settlement.bountyId,
    });

    // Step 5: Persist to Supabase & Return
    const updatedBounty = await upsertBountySettlement({
      bountyId: bountyId || existingBounty?.bounty_id || settlement.bountyId,
      bountyPda,
      txSignature: settlement.txSignature,
      prUrl,
      contributorWallet,
      audioBase64: audioResult.audioBase64,
      fallbackMeta: {
        bountyId: settlement.bountyId,
        maintainerWallet: settlement.maintainerWallet,
        repoUrl: settlement.repoUrl,
        issueNumber: targetIssueNumber,
        rewardSol: finalRewardSol,
      },
    });

    return res.json({
      verified: true,
      txSignature: settlement.txSignature,
      explorerUrl: settlement.explorerUrl,
      audioBase64: audioResult.audioBase64,
      audioTranscript: audioResult.transcript,
      firecrawlSummary: firecrawlCheck.summary,
      bounty: updatedBounty,
    });
  } catch (err) {
    console.error("[POST /api/verify-pr] Error:", err.message);
    return res.status(400).json({
      verified: false,
      error: err.message || "Verification and settlement failed.",
    });
  }
});

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    const oraclePubkey = getOracleKeypair().publicKey.toBase58();
    const programId = getProgramId().toBase58();
    console.log(`========================================================`);
    console.log(
      `VeriBounty Oracle Server listening on http://localhost:${PORT}`
    );
    console.log(`Network           : Solana Devnet`);
    console.log(`Program ID        : ${programId}`);
    console.log(`Verifier Pubkey   : ${oraclePubkey}`);
    console.log(
      `Supabase Storage  : ${
        isSupabaseConfigured ? "Connected" : "Local JSON Fallback Active"
      }`
    );
    console.log(`========================================================`);
  });
}

export default app;
