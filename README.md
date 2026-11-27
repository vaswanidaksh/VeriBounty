# VeriBounty — Autonomous Open-Source & Security Bug Escrow on Solana

**Dev3pack Global Hackathon 2026** | **Target Network:** Solana Devnet

VeriBounty eliminates low-effort AI spam PRs and contributor payout ghosting with trustless, programmatic SOL escrow on Solana. Repository maintainers lock native SOL rewards directly inside a `BountyEscrow` Program Derived Address (PDA) tied to a GitHub repository and issue. When a contributor submits a Pull Request, the off-chain verification oracle scrapes the live PR via **Firecrawl**, validates the fix against the target issue, signs `verify_and_release` on **Solana Devnet** to transfer lamports directly from the PDA to the contributor wallet, logs settlement receipts in **Supabase**, and generates a 15-second **ElevenLabs** voice briefing for the maintainer.

---

## System Architecture & End-to-End Data Flow

```text
+------------------+       1. create_bounty (SOL)       +-----------------------+
|   Maintainer     | ---------------------------------> |  Solana Program (PDA) |
| (Wallet Adapter) |                                    |   [BountyEscrow]      |
+------------------+                                    +-----------+-----------+
         |                                                          |
         | 2. Save metadata                                         | 6. verify_and_release
         v                                                          |    (Direct Lamport Payout)
+------------------+                                                v
|     Supabase     | <----+                             +-----------------------+
| (bounties table) |      |                             |  Contributor Wallet   |
+------------------+      | 5. Update status +          +-----------------------+
         ^                |    txSignature + audio
         |                |
+------------------+      |                             +-----------------------+
|   Contributor    | -----+---> 3. POST /api/verify-pr  |  Node.js Oracle API   |
|  (Submits PR)    |                                    |  (Verifier Keypair)   |
+------------------+                                    +-----+-----------+-----+
                                                              |           |
                                     4a. Scrape & validate PR |           | 4b. Generate TTS alert
                                                              v           v
                                                     +------------+  +------------+
                                                     | Firecrawl  |  | ElevenLabs |
                                                     |    API     |  |    TTS     |
                                                     +------------+  +------------+
```

---

## Monorepo Layout

```text
veribounty/
├── anchor/
│   ├── programs/veribounty/src/lib.rs   # Core Anchor escrow program (<170 lines)
│   ├── tests/veribounty.js              # Mocha/Chai integration tests (4/4 flows)
│   ├── target/idl/veribounty.json       # Anchor IDL
│   └── Anchor.toml
├── server/
│   ├── index.js                         # Express API & Oracle worker
│   ├── idl/veribounty.json              # Synced Anchor IDL
│   ├── services/
│   │   ├── firecrawl.js                 # GitHub PR scraping & validation
│   │   ├── solana.js                    # Anchor client & verifier signer
│   │   └── elevenlabs.js                # TTS audio briefing generator (eleven_turbo_v2_5)
│   └── package.json
├── web/
│   ├── src/
│   │   ├── components/                  # Navbar, MetricsStrip, BountyCard, CreateModal, ClaimModal
│   │   ├── hooks/useVeriBounty.js       # Anchor program + Wallet Adapter hooks
│   │   ├── lib/supabase.js              # Supabase client + Oracle REST sync
│   │   └── App.jsx
│   └── package.json
├── supabase/
│   └── schema.sql                       # PostgreSQL table & RLS definitions
├── .env.example
└── README.md
```

---

## Solana Devnet Program Details

- **Default Program ID:** `Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS` (syncable via `anchor keys sync`)
- **PDA Seeds:** `[b"bounty", maintainer.key().as_ref(), bounty_id.as_bytes()]`
- **Instructions:**
  1. `create_bounty(bounty_id, repo_url, reward_lamports, verifier)` — Transfers `reward_lamports` from `maintainer` into `bounty_escrow` PDA via `system_program::transfer` and initializes state.
  2. `verify_and_release(pr_url)` — Enforces `has_one = verifier`, mutates lamports directly from `bounty_escrow` to `contributor`, and closes the PDA (`close = maintainer` reclaims account rent to maintainer).
  3. `cancel_bounty()` — Enforces `has_one = maintainer`, refunds `reward_lamports` to `maintainer`, and closes the PDA.
- **Devnet Explorer Link:** [View Program on Solana Explorer (Devnet)](https://explorer.solana.com/address/Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS?cluster=devnet)

---

## Quickstart & Deployment Guide

### 1. Build, Test & Deploy Anchor Program (`/anchor`)

```bash
cd anchor
npm install

# Sync program keypair, build, and run all 4 integration tests
anchor keys sync
anchor build
anchor test

# Deploy to Solana Devnet
solana config set --url devnet
solana airdrop 2
anchor deploy --provider.cluster devnet
```

After deploying to Devnet, copy the deployed Program ID into `.env` (`PROGRAM_ID` and `VITE_PROGRAM_ID`).

### 2. Configure Database (`/supabase`)

Open the Supabase SQL Editor for your project and run the contents of [`supabase/schema.sql`](./supabase/schema.sql) to create the `public.bounties` table and RLS policies.

> **Note:** If you launch the server before configuring Supabase keys, `/server` automatically activates a persistent local JSON fallback store so you can test the entire on-chain + Oracle workflow immediately.

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Fill in `.env` with your keys:
- `ORACLE_PRIVATE_KEY`: Base58-encoded secret key for the Oracle verifier wallet (if omitted, `/server` auto-generates a persistent Oracle keypair on first boot and logs its public key and Base58 private key). Fund the Oracle verifier wallet on Devnet (`solana airdrop 1 <ORACLE_PUBKEY> --url devnet`) so it can pay transaction fees for `verify_and_release`.
- `FIRECRAWL_API_KEY`: Firecrawl API key (`fc-...`).
- `ELEVENLABS_API_KEY`: ElevenLabs API key (`sk_...`).
- `SUPABASE_URL` / `SUPABASE_ANON_KEY`: Your Supabase project URL and anon public key.

### 4. Launch the Oracle Verification Server (`/server`)

```bash
cd server
npm install
npm run start
```

Verify the Oracle health endpoint:
```bash
curl http://localhost:3001/api/health
```

### 5. Launch the Frontend Dashboard (`/web`)

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:5173` in your browser with Phantom or Solflare set to **Solana Devnet**:
1. Click **Devnet Airdrop (1 SOL)** in the top navigation bar to fund your wallet.
2. Click **Create Bounty** to lock SOL inside a new `BountyEscrow` PDA on Devnet.
3. Click **Submit PR & Claim** on any open bounty, paste a GitHub Pull Request URL (or click **Append Demo Bypass Flag** for deterministic offline/rate-limit demo testing), and watch the 3-step Firecrawl -> Solana Devnet -> ElevenLabs settlement pipeline execute live.
