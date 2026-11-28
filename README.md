# VeriBounty — Autonomous Open-Source & Security Bug Escrow on Solana

**Dev3pack Global Hackathon 2026** | **Target Network:** Solana Devnet

- **Live Deployed Application (Vercel):** [https://veribounty-six.vercel.app](https://veribounty-six.vercel.app)
- **Live Demo Video Walkthrough (YouTube):** [https://youtu.be/vHK2ryKhHd4](https://youtu.be/vHK2ryKhHd4)
- **GitHub Repository:** [https://github.com/vaswanidaksh/VeriBounty](https://github.com/vaswanidaksh/VeriBounty)
- **Solana Devnet Program Explorer:** [Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS](https://explorer.solana.com/address/Fg6PaFpoGXkYsidMpWTK6W2BeZ7FEfcYkg476zPFsLnS?cluster=devnet)

---

## Product Overview

VeriBounty eliminates low-effort AI spam Pull Requests and contributor payout ghosting with trustless, programmatic SOL escrow on Solana. Repository maintainers lock native SOL rewards directly inside a `BountyEscrow` Program Derived Address (PDA) tied to a GitHub repository and issue. When a contributor submits a Pull Request, the off-chain verification oracle scrapes the live PR via **Firecrawl**, validates the fix against the target issue, signs `verify_and_release` on **Solana Devnet** to transfer lamports directly from the PDA to the contributor wallet, logs settlement receipts and contributor rankings in **Supabase**, and generates a 15-second **ElevenLabs** voice briefing for the maintainer.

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

## Sponsor Stack Integrations

| Sponsor / Track | How It Is Integrated in VeriBounty | Key Source Files |
| :--- | :--- | :--- |
| **Solana & Anchor** | Single `BountyEscrow` PDA (`[b"bounty", maintainer, bounty_id]`) holding native SOL upfront, direct lamport mutation on `verify_and_release` (`has_one = verifier`), and automatic rent reclamation via `close = maintainer`. | [`anchor/programs/veribounty/src/lib.rs`](./anchor/programs/veribounty/src/lib.rs)<br>[`web/src/hooks/useVeriBounty.js`](./web/src/hooks/useVeriBounty.js) |
| **Firecrawl API** | Scrapes live GitHub Pull Request pages into Markdown (`firecrawl.scrapeUrl(prUrl, { formats: ['markdown'] })`), validating repository ownership, PR diff markers, and target issue resolution before releasing funds. | [`server/services/firecrawl.js`](./server/services/firecrawl.js) |
| **ElevenLabs TTS** | Calls `eleven_turbo_v2_5` (`POST /v1/text-to-speech/{VOICE_ID}`) upon on-chain settlement to synthesize a 15-second maintainer audio briefing, persisted as Base64 audio and playable directly on settled bounty cards. | [`server/services/elevenlabs.js`](./server/services/elevenlabs.js) |
| **Supabase** | PostgreSQL database (`public.bounties` + `public.contributor_leaderboard` view) with Row-Level Security policies storing bounty metadata, Devnet transaction signatures, voice briefings, and live Contributor Leaderboard rankings. | [`supabase/schema.sql`](./supabase/schema.sql)<br>[`web/src/components/LeaderboardView.jsx`](./web/src/components/LeaderboardView.jsx) |

---

## Key Platform Features

- **Multi-Wallet Support (`WalletModal.jsx`):** Connects native Solana extensions (**Phantom**, **Solflare**, **Backpack**, **OKX Wallet**, **Coinbase/Brave**) alongside **MetaMask** (via EIP-6963 discovery and deterministic Solana Devnet Ed25519 signer pairing) and an optional **Devnet Sandbox Wallet**.
- **Dedicated Role Workspaces (`Maintainer Escrow Studio` & `Contributor Bounty Hub`):** Strict role separation with a 1-click role switcher, live GitHub repository PR synchronization, and responsive mobile/desktop navigation.
- **Interactive 5-Stage Motion Architecture (`ArchitectureAnimator.jsx`):** Visualizes the live autonomous escrow pipeline with real-time Devnet telemetry and code inspection.
- **Verified Contributor Leaderboard (`LeaderboardView.jsx`):** Ranks open-source contributors by total SOL earned and verified Pull Requests merged, with clickable Solana Explorer links.

---

## Monorepo Layout

```text
veribounty/
├── anchor/
│   ├── programs/veribounty/src/lib.rs   # Core Anchor escrow program (154 lines)
│   ├── tests/veribounty.js              # Mocha/Chai integration tests (4/4 flows)
│   ├── target/idl/veribounty.json       # Anchor IDL
│   └── Anchor.toml
├── server/
│   ├── index.js                         # Express API & Oracle worker
│   ├── idl/veribounty.js                # Bundled Anchor IDL module
│   ├── services/
│   │   ├── firecrawl.js                 # GitHub PR scraping & validation
│   │   ├── solana.js                    # Anchor client & verifier signer
│   │   └── elevenlabs.js                # TTS audio briefing generator (eleven_turbo_v2_5)
│   └── package.json
├── web/
│   ├── src/
│   │   ├── components/                  # OnboardingPortal, Sidebar, ArchitectureAnimator,
│   │   │                                # BountyCard, CreateModal, ClaimModal, WalletModal,
│   │   │                                # LeaderboardView, OraclePipelineView, MetricsStrip
│   │   ├── hooks/useVeriBounty.js       # Anchor program + Multi-Wallet hooks
│   │   ├── lib/supabase.js              # Supabase client + Oracle REST sync
│   │   └── App.jsx
│   └── package.json
├── supabase/
│   └── schema.sql                       # PostgreSQL table, RLS & leaderboard view definitions
├── api/
│   └── index.js                         # Vercel Serverless Express entry point
├── vercel.json
├── .env.example
└── README.md
```

---

## Quickstart & Local Development

### 1. Run Smart Contract Tests (`/anchor`)

```bash
cd anchor
npm install
npm test
```

*(If deploying a new binary to Solana Devnet via Anchor CLI: `anchor keys sync && anchor build && anchor deploy --provider.cluster devnet`).*

### 2. Configure Database (`/supabase`)

Open the Supabase SQL Editor for your project and run [`supabase/schema.sql`](./supabase/schema.sql) to create `public.bounties`, RLS policies, and the `public.contributor_leaderboard` view.

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Fill in `.env` with your keys (`SOLANA_RPC_URL`, `PROGRAM_ID`, `ORACLE_PRIVATE_KEY`, `FIRECRAWL_API_KEY`, `ELEVENLABS_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`).

### 4. Launch the Oracle Server (`/server`) & Frontend (`/web`)

```bash
# Terminal 1: Start Oracle Verification Server on http://localhost:3001
cd server
npm install
npm run start

# Terminal 2: Start Vite Frontend on http://localhost:5173
cd web
npm install
npm run dev
```
