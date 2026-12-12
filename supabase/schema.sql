-- Let's Jam (Jammie.ai) — Supabase PostgreSQL Schema
-- Run this SQL in the Supabase SQL Editor to provision all tables and indexes.

create extension if not exists "pgcrypto";

-- 1. Players (guest-first sessions)
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 50),
  session_id text not null,
  avatar_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_players_session_id on public.players (session_id);

-- 2. Game Results & Power Card snapshots
create table if not exists public.game_results (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references public.players (id) on delete set null,
  player_name text not null check (char_length(trim(player_name)) between 1 and 50),
  founder_id text not null,
  founder_reached text not null,
  level_reached integer not null check (level_reached between 1 and 5),
  total_score integer not null check (total_score between 0 and 10000),
  villains_defeated integer not null check (villains_defeated between 0 and 5),
  successful_hits integer not null default 0 check (successful_hits >= 0),
  outcome text not null check (outcome in ('won', 'lost')),
  card_rarity text check (card_rarity in ('COMMON', 'NORMAL', 'UNIQUE', 'RARE', 'LEGENDARY_GOLD')),
  created_at timestamptz not null default now()
);

create index if not exists idx_game_results_score on public.game_results (total_score desc, created_at desc);

-- 3. Shareable Challenges ("Beat my score!")
create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  result_id uuid references public.game_results (id) on delete set null,
  challenger_name text not null check (char_length(trim(challenger_name)) between 1 and 50),
  target_score integer not null check (target_score between 0 and 10000),
  level_reached integer not null check (level_reached between 1 and 5),
  founder_reached text not null,
  card_rarity text,
  created_at timestamptz not null default now()
);

-- 4. Jammie.ai Waitlist
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 80),
  email text not null unique,
  source_result_id uuid references public.game_results (id) on delete set null,
  created_at timestamptz not null default now()
);

create unique index if not exists idx_waitlist_email_lower on public.waitlist (lower(email));

-- Enable RLS (service role key used strictly on server bypasses RLS safely)
alter table public.players enable row level security;
alter table public.game_results enable row level security;
alter table public.challenges enable row level security;
alter table public.waitlist enable row level security;
