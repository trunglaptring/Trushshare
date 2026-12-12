-- =============================================================================
-- Migration: 20261205000004_ui_schema_extensions.sql
-- Purpose: Additive schema extensions required by the Vietnamese F&B UI:
--          - worker_experiences table
--          - worker_profiles.headline & location_summary
--          - jobs.requirements
--          - businesses.short_description & updated public_businesses view
-- =============================================================================

-- 1. Extend worker_profiles
alter table public.worker_profiles
  add column if not exists headline text,
  add column if not exists location_summary text;

-- 2. Extend jobs
alter table public.jobs
  add column if not exists requirements text[] not null default '{}';

alter table public.jobs
  drop constraint if exists jobs_requirements_count;

alter table public.jobs
  add constraint jobs_requirements_count check (cardinality(requirements) <= 20);

-- 3. Extend businesses & update public_businesses view
alter table public.businesses
  add column if not exists short_description text;

create or replace view public.public_businesses as
select
  b.id,
  b.brand_name,
  b.business_type,
  b.verification_status,
  b.verified_at,
  b.created_at,
  b.short_description
from public.businesses b
where b.verification_status = 'verified';

revoke all on public.public_businesses from public;
grant select on public.public_businesses to anon, authenticated;

-- 4. Create worker_experiences table
create table if not exists public.worker_experiences (
  id uuid primary key default gen_random_uuid(),
  worker_id uuid not null references public.worker_profiles (user_id) on delete cascade,
  role_title text not null,
  store_name text not null,
  period text not null,
  summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint worker_experiences_role_len check (char_length(trim(role_title)) between 2 and 120),
  constraint worker_experiences_store_len check (char_length(trim(store_name)) between 2 and 120),
  constraint worker_experiences_period_len check (char_length(trim(period)) between 2 and 80)
);

create index if not exists idx_worker_experiences_worker_id
  on public.worker_experiences (worker_id, created_at desc);

drop trigger if exists trg_worker_experiences_updated_at on public.worker_experiences;
create trigger trg_worker_experiences_updated_at
  before update on public.worker_experiences
  for each row execute function public.set_updated_at();

alter table public.worker_experiences enable row level security;

drop policy if exists "Worker experiences are viewable" on public.worker_experiences;
create policy "Worker experiences are viewable"
  on public.worker_experiences for select
  to anon, authenticated
  using (true);

drop policy if exists "Workers can manage own experiences" on public.worker_experiences;
create policy "Workers can manage own experiences"
  on public.worker_experiences for all
  to authenticated
  using (worker_id = auth.uid())
  with check (worker_id = auth.uid());
