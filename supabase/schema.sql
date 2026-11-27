-- VeriBounty PostgreSQL Schema for Supabase
create table if not exists public.bounties (
  id uuid primary key default gen_random_uuid(),
  bounty_id text unique not null,
  pda_address text unique not null,
  maintainer_wallet text not null,
  repo_url text not null,
  issue_number text not null,
  title text not null,
  description text,
  reward_sol numeric not null,
  status text not null default 'OPEN' check (status in ('OPEN', 'SETTLED', 'CANCELLED')),
  create_tx_signature text not null,
  settle_tx_signature text,
  winning_pr_url text,
  contributor_wallet text,
  audio_briefing_base64 text,
  created_at timestamptz default now(),
  settled_at timestamptz
);

create index if not exists idx_bounties_status on public.bounties(status);
create index if not exists idx_bounties_created_at on public.bounties(created_at desc);

-- Enable public read/write access for hackathon frontend board & oracle worker
alter table public.bounties enable row level security;

drop policy if exists "Public read access" on public.bounties;
create policy "Public read access" on public.bounties for select using (true);

drop policy if exists "Public insert access" on public.bounties;
create policy "Public insert access" on public.bounties for insert with check (true);

drop policy if exists "Public update access" on public.bounties;
create policy "Public update access" on public.bounties for update using (true);

-- Contributor Leaderboard SQL View (aggregates settled bounties per contributor wallet)
create or replace view public.contributor_leaderboard as
select
  contributor_wallet,
  count(*)::int as verified_prs_count,
  sum(reward_sol)::numeric as total_sol_earned,
  max(settled_at) as latest_settled_at
from public.bounties
where status = 'SETTLED' and contributor_wallet is not null
group by contributor_wallet
order by total_sol_earned desc, verified_prs_count desc;

