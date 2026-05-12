-- Adds columns needed for publishing + tracking.
-- Run after 001_scheduled_posts.sql

alter table public.scheduled_posts
  add column if not exists platform_post_id text,
  add column if not exists published_at timestamptz,
  add column if not exists error text;

create index if not exists scheduled_posts_due_idx
  on public.scheduled_posts (scheduled_at)
  where status = 'scheduled';

