-- Creates a minimal scheduled_posts table for local demo scheduling.
-- Run in Supabase Dashboard -> SQL Editor.

create table if not exists public.scheduled_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  platform text not null,
  content text not null,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.scheduled_posts enable row level security;

create policy "users can read own scheduled posts"
on public.scheduled_posts for select
using (auth.uid() = user_id);

create policy "users can insert own scheduled posts"
on public.scheduled_posts for insert
with check (auth.uid() = user_id);

create policy "users can delete own scheduled posts"
on public.scheduled_posts for delete
using (auth.uid() = user_id);

