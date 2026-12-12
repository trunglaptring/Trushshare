-- =============================================================================
-- Migration: 20261205000001_initial_schema.sql
-- Purpose: Initial database schema design for F&B Workforce Marketplace.
-- NOTE: Design proposal ready for review before applying via `supabase db push`.
--       Contains zero destructive statements and zero seed/mock data.
-- =============================================================================

-- Extensions
create extension if not exists pgcrypto;

-- =============================================================================
-- 1. ENUMS
-- =============================================================================

create type public.verification_status as enum (
  'pending',
  'verified',
  'rejected'
);

create type public.verification_target_type as enum (
  'worker_identity',
  'contact_phone',
  'business_registration'
);

create type public.employment_type as enum (
  'part_time',
  'shift',
  'seasonal'
);

create type public.pay_unit as enum (
  'hourly',
  'shift',
  'daily',
  'monthly'
);

create type public.job_status as enum (
  'draft',
  'open',
  'paused',
  'closed'
);

create type public.application_status as enum (
  'pending',
  'shortlisted',
  'accepted',
  'rejected',
  'withdrawn'
);

create type public.transaction_status as enum (
  'active',
  'completed',
  'cancelled',
  'disputed'
);

create type public.participant_role as enum (
  'worker',
  'employer'
);

create type public.dispute_category as enum (
  'payment',
  'schedule_mismatch',
  'safety_conduct',
  'terms_breach',
  'other'
);

create type public.dispute_status as enum (
  'submitted',
  'under_review',
  'resolved_no_action',
  'resolved_mutual',
  'resolved_action_taken',
  'dismissed'
);

-- =============================================================================
-- 2. TABLES & RELATIONSHIPS
-- =============================================================================

-- Isolated admin accounts table: users cannot insert/update/delete rows here.
-- Admins are provisioned exclusively via privileged SQL/migrations.
create table public.admin_accounts (
  user_id uuid primary key references auth.users (id) on delete restrict,
  granted_note text not null,
  created_at timestamptz not null default now()
);

-- Public-safe profile (no private phone or email stored here).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_full_name_len check (char_length(trim(full_name)) between 2 and 120)
);

-- Strictly separated private contact details (never exposed publicly by default).
create table public.user_private_contacts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  phone text,
  contact_email text,
  phone_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_private_contacts_phone_len check (
    phone is null or char_length(trim(phone)) between 7 and 32
  )
);

-- Optional worker capability profile (1:1 with user profile; user may also own businesses).
create table public.worker_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  bio text,
  availability_summary text,
  is_student boolean not null default false,
  skills text[] not null default '{}',
  verification_status public.verification_status not null default 'pending',
  verified_at timestamptz,
  verified_by uuid references public.admin_accounts (user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint worker_profiles_skills_count check (cardinality(skills) <= 15)
);

-- Businesses owned by users (a user may own multiple businesses).
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  legal_name text not null,
  brand_name text not null,
  registration_number text,
  business_type text not null,
  headquarters_address text not null,
  verification_status public.verification_status not null default 'pending',
  verified_at timestamptz,
  verified_by uuid references public.admin_accounts (user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint businesses_legal_name_len check (char_length(trim(legal_name)) between 2 and 160),
  constraint businesses_brand_name_len check (char_length(trim(brand_name)) between 2 and 120)
);

-- Store recruitment channels managed by a business.
create table public.channels (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  name text not null,
  slug text not null,
  store_address text not null,
  district text not null,
  city text not null,
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint channels_slug_unique unique (slug),
  constraint channels_name_len check (char_length(trim(name)) between 2 and 120)
);

-- Job postings belonging to a store recruitment channel.
create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.channels (id) on delete cascade,
  title text not null,
  role_type text not null,
  description text not null,
  employment_type public.employment_type not null,
  pay_rate_amount numeric(12, 2) not null,
  pay_rate_currency char(3) not null default 'VND',
  pay_unit public.pay_unit not null,
  schedule_summary text not null,
  work_location text not null,
  slots_available integer not null default 1,
  status public.job_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_pay_positive check (pay_rate_amount > 0),
  constraint jobs_slots_positive check (slots_available >= 1),
  constraint jobs_title_len check (char_length(trim(title)) between 3 and 140)
);

-- Applications submitted by workers for existing jobs.
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs (id) on delete restrict,
  worker_id uuid not null references public.worker_profiles (user_id) on delete restrict,
  cover_note text,
  availability_note text,
  status public.application_status not null default 'pending',
  agreed_pay_rate_amount numeric(12, 2),
  agreed_pay_rate_currency char(3),
  agreed_pay_unit public.pay_unit,
  agreed_schedule_summary text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint applications_job_worker_unique unique (job_id, worker_id),
  constraint applications_agreed_pay_positive check (
    agreed_pay_rate_amount is null or agreed_pay_rate_amount > 0
  )
);

-- Work transactions originating strictly from accepted applications.
-- Agreed employment terms are snapshotted and locked against modification.
create table public.work_transactions (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete restrict,
  job_id uuid not null references public.jobs (id) on delete restrict,
  channel_id uuid not null references public.channels (id) on delete restrict,
  business_id uuid not null references public.businesses (id) on delete restrict,
  worker_id uuid not null references public.profiles (id) on delete restrict,
  employer_id uuid not null references public.profiles (id) on delete restrict,
  agreed_job_title text not null,
  agreed_pay_rate_amount numeric(12, 2) not null,
  agreed_pay_rate_currency char(3) not null,
  agreed_pay_unit public.pay_unit not null,
  agreed_schedule_summary text not null,
  agreed_work_location text not null,
  agreed_terms_snapshot jsonb not null,
  status public.transaction_status not null default 'active',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint work_transactions_distinct_parties check (worker_id <> employer_id),
  constraint work_transactions_pay_positive check (agreed_pay_rate_amount > 0)
);

-- Bilateral factual feedback (max 1 per participant per transaction; no numeric scores).
create table public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.work_transactions (id) on delete restrict,
  author_id uuid not null references public.profiles (id) on delete restrict,
  recipient_id uuid not null references public.profiles (id) on delete restrict,
  author_role public.participant_role not null,
  work_completed_as_agreed boolean not null,
  communication_clear boolean not null,
  would_work_again boolean not null,
  comment text not null,
  created_at timestamptz not null default now(),
  constraint feedbacks_one_per_participant unique (transaction_id, author_id),
  constraint feedbacks_distinct_parties check (author_id <> recipient_id),
  constraint feedbacks_comment_len check (char_length(trim(comment)) between 5 and 1000)
);

-- Dispute reports (neutral status lifecycle; never treated as proven allegations).
create table public.disputes (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.work_transactions (id) on delete restrict,
  reporter_id uuid not null references public.profiles (id) on delete restrict,
  reported_party_id uuid not null references public.profiles (id) on delete restrict,
  category public.dispute_category not null,
  summary text not null,
  status public.dispute_status not null default 'submitted',
  resolution_note text,
  reviewed_by uuid references public.admin_accounts (user_id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint disputes_distinct_parties check (reporter_id <> reported_party_id),
  constraint disputes_summary_len check (char_length(trim(summary)) between 20 and 2000)
);

-- Private dispute evidence metadata (files stored in private Supabase Storage bucket).
create table public.dispute_evidence (
  id uuid primary key default gen_random_uuid(),
  dispute_id uuid not null references public.disputes (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete restrict,
  storage_object_path text not null unique,
  mime_type text not null,
  file_size_bytes integer not null,
  description text,
  created_at timestamptz not null default now(),
  constraint dispute_evidence_size_limit check (file_size_bytes > 0 and file_size_bytes <= 10485760)
);

-- Verification requests for worker identity, contact phone, and business registration.
create table public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  business_id uuid references public.businesses (id) on delete cascade,
  target_type public.verification_target_type not null,
  status public.verification_status not null default 'pending',
  document_storage_path text,
  reviewed_by uuid references public.admin_accounts (user_id) on delete set null,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint verification_business_ref check (
    (target_type = 'business_registration' and business_id is not null)
    or (target_type <> 'business_registration' and business_id is null)
  )
);

-- Append-only administrative audit log.
create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.admin_accounts (user_id) on delete restrict,
  action_type text not null,
  target_table text not null,
  target_id uuid not null,
  reason text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint admin_actions_reason_len check (char_length(trim(reason)) >= 5)
);

-- =============================================================================
-- 3. INDEXES
-- =============================================================================

create index idx_businesses_owner_id on public.businesses (owner_id);
create index idx_businesses_verification_status on public.businesses (verification_status);

create index idx_channels_business_id on public.channels (business_id);
create index idx_channels_city_active on public.channels (city, is_active);

create index idx_jobs_channel_id on public.jobs (channel_id);
create index idx_jobs_status_published_at on public.jobs (status, published_at desc);

create index idx_applications_job_id_status on public.applications (job_id, status);
create index idx_applications_worker_id_created on public.applications (worker_id, created_at desc);

create index idx_work_transactions_worker_id on public.work_transactions (worker_id, created_at desc);
create index idx_work_transactions_employer_id on public.work_transactions (employer_id, created_at desc);
create index idx_work_transactions_status on public.work_transactions (status);

create index idx_feedbacks_recipient_id on public.feedbacks (recipient_id, created_at desc);
create index idx_feedbacks_transaction_id on public.feedbacks (transaction_id);

create index idx_disputes_transaction_id on public.disputes (transaction_id);
create index idx_disputes_status_created on public.disputes (status, created_at desc);
create index idx_dispute_evidence_dispute_id on public.dispute_evidence (dispute_id);

create index idx_verification_requests_status on public.verification_requests (status, created_at asc);
create index idx_admin_actions_target on public.admin_actions (target_table, target_id, created_at desc);

-- =============================================================================
-- 4. SECURITY & INTEGRITY FUNCTIONS / TRIGGERS
-- =============================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_accounts aa
    where aa.user_id = auth.uid()
  );
$$;

-- Prevent business owners from applying to their own business's job postings.
create or replace function public.enforce_no_self_application()
returns trigger
language plpgsql
as $$
declare
  v_owner_id uuid;
begin
  select b.owner_id
  into v_owner_id
  from public.jobs j
  join public.channels c on c.id = j.channel_id
  join public.businesses b on b.id = c.business_id
  where j.id = new.job_id;

  if v_owner_id is null then
    raise exception 'Job does not exist';
  end if;

  if v_owner_id = new.worker_id then
    raise exception 'Business owners cannot apply to their own job listings';
  end if;

  return new;
end;
$$;

-- Enforce that transactions originate strictly from accepted applications
-- and derive authentic party IDs from the database rather than trusting input.
create or replace function public.enforce_transaction_from_accepted_application()
returns trigger
language plpgsql
as $$
declare
  v_app record;
begin
  select
    a.id as application_id,
    a.status as application_status,
    a.worker_id,
    j.id as job_id,
    c.id as channel_id,
    b.id as business_id,
    b.owner_id as employer_id
  into v_app
  from public.applications a
  join public.jobs j on j.id = a.job_id
  join public.channels c on c.id = j.channel_id
  join public.businesses b on b.id = c.business_id
  where a.id = new.application_id;

  if not found then
    raise exception 'Referenced application does not exist';
  end if;

  if v_app.application_status <> 'accepted' then
    raise exception 'Work transaction requires an accepted application';
  end if;

  if new.job_id <> v_app.job_id
    or new.channel_id <> v_app.channel_id
    or new.business_id <> v_app.business_id
    or new.worker_id <> v_app.worker_id
    or new.employer_id <> v_app.employer_id then
    raise exception 'Transaction references must match the accepted application hierarchy';
  end if;

  return new;
end;
$$;

-- Preserve original agreed employment terms on work_transactions.
create or replace function public.prevent_agreed_terms_mutation()
returns trigger
language plpgsql
as $$
begin
  if new.application_id <> old.application_id
    or new.job_id <> old.job_id
    or new.channel_id <> old.channel_id
    or new.business_id <> old.business_id
    or new.worker_id <> old.worker_id
    or new.employer_id <> old.employer_id
    or new.agreed_job_title <> old.agreed_job_title
    or new.agreed_pay_rate_amount <> old.agreed_pay_rate_amount
    or new.agreed_pay_rate_currency <> old.agreed_pay_rate_currency
    or new.agreed_pay_unit <> old.agreed_pay_unit
    or new.agreed_schedule_summary <> old.agreed_schedule_summary
    or new.agreed_work_location <> old.agreed_work_location
    or new.agreed_terms_snapshot <> old.agreed_terms_snapshot then
    raise exception 'Agreed employment terms on a work transaction are immutable';
  end if;

  return new;
end;
$$;

-- Ensure feedback belongs to a completed transaction and matches a valid participant.
create or replace function public.enforce_feedback_participant()
returns trigger
language plpgsql
as $$
declare
  v_tx record;
begin
  select worker_id, employer_id, status
  into v_tx
  from public.work_transactions
  where id = new.transaction_id;

  if not found then
    raise exception 'Referenced work transaction does not exist';
  end if;

  if v_tx.status <> 'completed' then
    raise exception 'Feedback can only be submitted for completed transactions';
  end if;

  if new.author_id = v_tx.worker_id then
    if new.author_role <> 'worker' or new.recipient_id <> v_tx.employer_id then
      raise exception 'Worker feedback must target the transaction employer';
    end if;
  elsif new.author_id = v_tx.employer_id then
    if new.author_role <> 'employer' or new.recipient_id <> v_tx.worker_id then
      raise exception 'Employer feedback must target the transaction worker';
    end if;
  else
    raise exception 'Only transaction participants may submit feedback';
  end if;

  return new;
end;
$$;

-- Updated_at triggers
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_user_private_contacts_updated_at before update on public.user_private_contacts
  for each row execute function public.set_updated_at();
create trigger trg_worker_profiles_updated_at before update on public.worker_profiles
  for each row execute function public.set_updated_at();
create trigger trg_businesses_updated_at before update on public.businesses
  for each row execute function public.set_updated_at();
create trigger trg_channels_updated_at before update on public.channels
  for each row execute function public.set_updated_at();
create trigger trg_jobs_updated_at before update on public.jobs
  for each row execute function public.set_updated_at();
create trigger trg_applications_updated_at before update on public.applications
  for each row execute function public.set_updated_at();
create trigger trg_work_transactions_updated_at before update on public.work_transactions
  for each row execute function public.set_updated_at();
create trigger trg_disputes_updated_at before update on public.disputes
  for each row execute function public.set_updated_at();
create trigger trg_verification_requests_updated_at before update on public.verification_requests
  for each row execute function public.set_updated_at();

-- Business integrity triggers
create trigger trg_applications_no_self_apply
  before insert on public.applications
  for each row execute function public.enforce_no_self_application();

create trigger trg_work_transactions_from_accepted_app
  before insert on public.work_transactions
  for each row execute function public.enforce_transaction_from_accepted_application();

create trigger trg_work_transactions_immutable_terms
  before update on public.work_transactions
  for each row execute function public.prevent_agreed_terms_mutation();

create trigger trg_feedbacks_participant_check
  before insert on public.feedbacks
  for each row execute function public.enforce_feedback_participant();

-- =============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================

alter table public.admin_accounts enable row level security;
alter table public.profiles enable row level security;
alter table public.user_private_contacts enable row level security;
alter table public.worker_profiles enable row level security;
alter table public.businesses enable row level security;
alter table public.channels enable row level security;
alter table public.jobs enable row level security;
alter table public.applications enable row level security;
alter table public.work_transactions enable row level security;
alter table public.feedbacks enable row level security;
alter table public.disputes enable row level security;
alter table public.dispute_evidence enable row level security;
alter table public.verification_requests enable row level security;
alter table public.admin_actions enable row level security;

-- admin_accounts: only admins can view their own/admin status; zero client writes.
create policy "Admins can view admin accounts"
  on public.admin_accounts for select
  to authenticated
  using (public.is_admin());

-- profiles: readable by authenticated/public marketplace viewers; self-managed writes.
create policy "Profiles are viewable"
  on public.profiles for select
  to anon, authenticated
  using (true);

create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- user_private_contacts: NEVER public. Only owner, admin, or counterparty in an
-- accepted application / active or completed transaction.
create policy "Owner or admin or active counterparty can view private contacts"
  on public.user_private_contacts for select
  to authenticated
  using (
    user_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.work_transactions wt
      where wt.status in ('active', 'completed', 'disputed')
        and (
          (wt.worker_id = auth.uid() and wt.employer_id = user_private_contacts.user_id)
          or (wt.employer_id = auth.uid() and wt.worker_id = user_private_contacts.user_id)
        )
    )
  );

create policy "Users can insert own private contacts"
  on public.user_private_contacts for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update own private contacts"
  on public.user_private_contacts for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- worker_profiles: public-safe worker info readable; owner manages own row;
-- verification fields protected via server/admin workflow.
create policy "Worker profiles are viewable"
  on public.worker_profiles for select
  to anon, authenticated
  using (true);

create policy "Users can create own worker profile"
  on public.worker_profiles for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and verification_status = 'pending'
    and verified_at is null
    and verified_by is null
  );

create policy "Users can update own worker profile without self-verifying"
  on public.worker_profiles for update
  to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (
      user_id = auth.uid()
      and verification_status = (select wp.verification_status from public.worker_profiles wp where wp.user_id = auth.uid())
      and verified_at is not distinct from (select wp.verified_at from public.worker_profiles wp where wp.user_id = auth.uid())
      and verified_by is not distinct from (select wp.verified_by from public.worker_profiles wp where wp.user_id = auth.uid())
    )
  );

-- businesses: public can view verified businesses; owners and admins can view pending/rejected.
create policy "Verified businesses are public and owners/admins see their own"
  on public.businesses for select
  to anon, authenticated
  using (
    verification_status = 'verified'
    or owner_id = auth.uid()
    or public.is_admin()
  );

create policy "Authenticated users can create a business pending verification"
  on public.businesses for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and verification_status = 'pending'
    and verified_at is null
    and verified_by is null
  );

create policy "Business owners or admins can update business without self-verifying"
  on public.businesses for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (
    public.is_admin()
    or (
      owner_id = auth.uid()
      and verification_status = (select b.verification_status from public.businesses b where b.id = businesses.id)
      and verified_at is not distinct from (select b.verified_at from public.businesses b where b.id = businesses.id)
      and verified_by is not distinct from (select b.verified_by from public.businesses b where b.id = businesses.id)
    )
  );

-- channels: active channels under verified businesses are public; owners/admins manage.
create policy "Active channels of verified businesses are viewable"
  on public.channels for select
  to anon, authenticated
  using (
    (
      is_active = true
      and exists (
        select 1 from public.businesses b
        where b.id = channels.business_id
          and b.verification_status = 'verified'
      )
    )
    or exists (
      select 1 from public.businesses b
      where b.id = channels.business_id
        and b.owner_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "Business owners can manage own channels"
  on public.channels for all
  to authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = channels.business_id
        and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.businesses b
      where b.id = channels.business_id
        and b.owner_id = auth.uid()
    )
  );

-- jobs: open jobs on active channels of verified businesses are public; owners/admins see all theirs.
create policy "Open jobs are viewable by public and all jobs by owner or admin"
  on public.jobs for select
  to anon, authenticated
  using (
    (
      status = 'open'
      and exists (
        select 1
        from public.channels c
        join public.businesses b on b.id = c.business_id
        where c.id = jobs.channel_id
          and c.is_active = true
          and b.verification_status = 'verified'
      )
    )
    or exists (
      select 1
      from public.channels c
      join public.businesses b on b.id = c.business_id
      where c.id = jobs.channel_id
        and b.owner_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "Business owners can manage jobs in own channels"
  on public.jobs for all
  to authenticated
  using (
    exists (
      select 1
      from public.channels c
      join public.businesses b on b.id = c.business_id
      where c.id = jobs.channel_id
        and b.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.channels c
      join public.businesses b on b.id = c.business_id
      where c.id = jobs.channel_id
        and b.owner_id = auth.uid()
    )
  );

-- applications: visible only to the applicant worker, the job's business owner, or admin.
create policy "Applications visible to worker, job owner, or admin"
  on public.applications for select
  to authenticated
  using (
    worker_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1
      from public.jobs j
      join public.channels c on c.id = j.channel_id
      join public.businesses b on b.id = c.business_id
      where j.id = applications.job_id
        and b.owner_id = auth.uid()
    )
  );

create policy "Workers can submit applications as pending"
  on public.applications for insert
  to authenticated
  with check (
    worker_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1
      from public.jobs j
      join public.channels c on c.id = j.channel_id
      join public.businesses b on b.id = c.business_id
      where j.id = applications.job_id
        and j.status = 'open'
        and c.is_active = true
        and b.verification_status = 'verified'
    )
  );

create policy "Workers can withdraw own application and owners can decide"
  on public.applications for update
  to authenticated
  using (
    worker_id = auth.uid()
    or exists (
      select 1
      from public.jobs j
      join public.channels c on c.id = j.channel_id
      join public.businesses b on b.id = c.business_id
      where j.id = applications.job_id
        and b.owner_id = auth.uid()
    )
  )
  with check (
    (worker_id = auth.uid() and status = 'withdrawn')
    or exists (
      select 1
      from public.jobs j
      join public.channels c on c.id = j.channel_id
      join public.businesses b on b.id = c.business_id
      where j.id = applications.job_id
        and b.owner_id = auth.uid()
        and applications.status in ('pending', 'shortlisted', 'accepted', 'rejected')
    )
  );

-- work_transactions: visible only to participants and admins.
create policy "Work transactions visible to participants and admins"
  on public.work_transactions for select
  to authenticated
  using (
    worker_id = auth.uid()
    or employer_id = auth.uid()
    or public.is_admin()
  );

create policy "Employer can create transaction from accepted application"
  on public.work_transactions for insert
  to authenticated
  with check (employer_id = auth.uid());

create policy "Participants or admin can update transaction status"
  on public.work_transactions for update
  to authenticated
  using (
    worker_id = auth.uid()
    or employer_id = auth.uid()
    or public.is_admin()
  )
  with check (
    worker_id = auth.uid()
    or employer_id = auth.uid()
    or public.is_admin()
  );

-- feedbacks: factual feedback for completed transactions is readable by authenticated users
-- (or public profile pages) without any ranking/score aggregation; author can insert once.
create policy "Feedbacks are viewable by authenticated users"
  on public.feedbacks for select
  to authenticated
  using (true);

create policy "Transaction participant can submit one feedback"
  on public.feedbacks for insert
  to authenticated
  with check (author_id = auth.uid());

-- disputes: visible strictly to reporter, reported party, and admins (never public).
create policy "Disputes visible only to parties and admins"
  on public.disputes for select
  to authenticated
  using (
    reporter_id = auth.uid()
    or reported_party_id = auth.uid()
    or public.is_admin()
  );

create policy "Transaction participant can file a dispute"
  on public.disputes for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and status = 'submitted'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1
      from public.work_transactions wt
      where wt.id = disputes.transaction_id
        and (
          (wt.worker_id = auth.uid() and wt.employer_id = disputes.reported_party_id)
          or (wt.employer_id = auth.uid() and wt.worker_id = disputes.reported_party_id)
        )
    )
  );

create policy "Only admins can update dispute review state"
  on public.disputes for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- dispute_evidence: strictly private to uploader and admins.
create policy "Dispute evidence accessible only to uploader and admins"
  on public.dispute_evidence for select
  to authenticated
  using (
    uploaded_by = auth.uid()
    or public.is_admin()
  );

create policy "Dispute participant can attach private evidence"
  on public.dispute_evidence for insert
  to authenticated
  with check (
    uploaded_by = auth.uid()
    and exists (
      select 1
      from public.disputes d
      where d.id = dispute_evidence.dispute_id
        and (d.reporter_id = auth.uid() or d.reported_party_id = auth.uid())
    )
  );

-- verification_requests: visible to requester and admins; only admins decide status.
create policy "Verification requests visible to owner and admins"
  on public.verification_requests for select
  to authenticated
  using (user_id = auth.uid() or public.is_admin());

create policy "Users can submit verification requests as pending"
  on public.verification_requests for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
  );

create policy "Only admins can review verification requests"
  on public.verification_requests for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- admin_actions: append-only audit log for admins.
create policy "Admins can view audit logs"
  on public.admin_actions for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert audit logs for themselves"
  on public.admin_actions for insert
  to authenticated
  with check (public.is_admin() and admin_id = auth.uid());

-- =============================================================================
-- 6. PRIVATE STORAGE BUCKETS (PROPOSAL)
-- =============================================================================
-- Buckets to provision as PRIVATE (public = false):
--   1. `dispute-evidence`: path convention `<dispute_id>/<uploader_user_id>/<filename>`
--      - INSERT/SELECT allowed only when auth.uid() matches uploader folder or public.is_admin().
--   2. `verification-documents`: path convention `<user_id>/<request_id>/<filename>`
--      - INSERT/SELECT allowed only when auth.uid() matches user folder or public.is_admin().
