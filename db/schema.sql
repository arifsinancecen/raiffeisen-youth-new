-- ============================================================
-- Raiffeisen Youth — Supabase schema (DEMO ONLY, mock banking)
-- Run this in the Supabase SQL editor before seed.sql.
-- ============================================================

create extension if not exists "pgcrypto"; -- for gen_random_uuid()

-- Drop in dependency order so you can re-run this file freely
drop table if exists events cascade;
drop table if exists redemptions cascade;
drop table if exists user_missions cascade;
drop table if exists squad_members cascade;
drop table if exists users cascade;
drop table if exists squads cascade;
drop table if exists rewards cascade;
drop table if exists missions cascade;
drop table if exists campuses cascade;

-- Universities that compete in the Campus League
create table campuses (
  id         uuid primary key default gen_random_uuid(),
  name       text unique not null,
  xp         integer not null default 0,
  created_at timestamptz default now()
);

-- One squad per user (created on profile signup)
create table squads (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default 'Campus Savers',
  goal       integer not null default 100,
  progress   integer not null default 0,
  quest_done boolean not null default false,
  created_at timestamptz default now()
);

-- The player. All gamified counters live here.
create table users (
  id              uuid primary key default gen_random_uuid(),
  full_name       text,
  email           text,
  phone           text,
  dob             date,
  university      text,
  campus_id       uuid references campuses(id),
  city            text,
  address         text,
  mock_id         text,                       -- fake student/national ID
  onboarding_step integer not null default 1, -- 1=profile 2=verify 3=done
  xp              integer not null default 0,
  sparks          integer not null default 0,
  balance         numeric(10,2) not null default 125.50,
  savings         numeric(10,2) not null default 0,
  streak_days     integer not null default 0,
  squad_id        uuid references squads(id),
  created_at      timestamptz default now()
);

-- People shown in a squad (the user + friends invited)
create table squad_members (
  id         uuid primary key default gen_random_uuid(),
  squad_id   uuid references squads(id) on delete cascade,
  name       text not null,
  is_user    boolean not null default false,
  created_at timestamptz default now()
);

-- Catalog of daily missions
create table missions (
  id         uuid primary key default gen_random_uuid(),
  key        text unique not null,
  title      text not null,
  xp         integer not null default 0,
  sparks     integer not null default 0,
  created_at timestamptz default now()
);

-- Which missions a user has completed (one row per completion)
create table user_missions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references users(id) on delete cascade,
  mission_id   uuid references missions(id) on delete cascade,
  status       text not null default 'completed',
  completed_at timestamptz default now(),
  unique (user_id, mission_id)   -- prevents double rewards
);

-- Catalog of redeemable rewards
create table rewards (
  id         uuid primary key default gen_random_uuid(),
  key        text unique not null,
  name       text not null,
  tag        text,
  cost       integer not null,   -- price in Sparks
  created_at timestamptz default now()
);

-- A record each time a user spends Sparks
create table redemptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references users(id) on delete cascade,
  reward_id  uuid references rewards(id) on delete cascade,
  created_at timestamptz default now()
);

-- Append-only event log (every action writes one row)
create table events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references users(id) on delete cascade,
  type       text not null,
  payload    jsonb default '{}'::jsonb,
  created_at timestamptz default now()
);

create index on events (user_id, created_at desc);
create index on user_missions (user_id);

-- NOTE: Row Level Security is intentionally left OFF for this demo.
-- The API routes use the Supabase SERVICE ROLE key on the server only.
-- Do NOT ship this to production without RLS + auth.

-- ============================================================
-- Atomic increment for the SHARED campus leaderboard.
-- A single UPDATE is row-atomic, so simultaneous users can't
-- lose each other's XP contributions. Used by addCampusXp().
-- ============================================================
create or replace function increment_campus_xp(p_campus_id uuid, p_amount int)
returns void language sql as $$
  update campuses set xp = xp + p_amount where id = p_campus_id;
$$;
