-- =============================================================================
-- Migration: 20261205000002_security_and_state_hardening.sql
-- Purpose: Additive security, privacy, RLS recursion, and state-machine
--          hardening on top of 20261205000001_initial_schema.sql.
-- NOTE: Non-destructive review candidate; do not overwrite initial migration.
-- =============================================================================

-- =============================================================================
-- 1. SAFE PRIVILEGE & OWNERSHIP HELPERS (NO RLS RECURSION)
-- =============================================================================

-- Identifies privileged database migration/service sessions without relying on
-- mutable client claims. Intended ONLY for SECURITY INVOKER triggers.
create or replace function public.is_privileged_db_session()
returns boolean
language sql
stable
as $$
  select current_user in ('postgres', 'supabase_admin', 'service_role')
    or coalesce(auth.role(), '') = 'service_role';
$$;

create or replace function public.is_business_verified(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.verification_status = 'verified'
  );
$$;

create or replace function public.is_business_owner(
  p_business_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.businesses b
    where b.id = p_business_id
      and b.owner_id = p_user_id
  );
$$;

create or replace function public.is_job_owner(
  p_job_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.channels c on c.id = j.channel_id
    join public.businesses b on b.id = c.business_id
    where j.id = p_job_id
      and b.owner_id = p_user_id
  );
$$;

create or replace function public.is_job_open_for_application(p_job_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.jobs j
    join public.channels c on c.id = j.channel_id
    join public.businesses b on b.id = c.business_id
    where j.id = p_job_id
      and j.status = 'open'
      and c.is_active = true
      and b.verification_status = 'verified'
  );
$$;

create or replace function public.is_application_job_owner(
  p_application_id uuid,
  p_user_id uuid default auth.uid()
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.applications a
    join public.jobs j on j.id = a.job_id
    join public.channels c on c.id = j.channel_id
    join public.businesses b on b.id = c.business_id
    where a.id = p_application_id
      and b.owner_id = p_user_id
  );
$$;

create or replace function public.get_application_job_context(p_job_id uuid)
returns table (
  owner_id uuid,
  job_title text,
  pay_rate_amount numeric(12, 2),
  pay_rate_currency char(3),
  pay_unit public.pay_unit,
  schedule_summary text,
  work_location text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    b.owner_id,
    j.title as job_title,
    j.pay_rate_amount,
    j.pay_rate_currency,
    j.pay_unit,
    j.schedule_summary,
    j.work_location
  from public.jobs j
  join public.channels c on c.id = j.channel_id
  join public.businesses b on b.id = c.business_id
  where j.id = p_job_id;
$$;

-- =============================================================================
-- 2. FIX #1: ELIMINATE RECURSIVE RLS ON worker_profiles & businesses
-- =============================================================================

drop policy if exists "Users can update own worker profile without self-verifying"
  on public.worker_profiles;

create policy "Users or admins can update worker profile"
  on public.worker_profiles for update
  to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create or replace function public.protect_worker_verification_fields()
returns trigger
language plpgsql
as $$
begin
  if new.user_id is distinct from old.user_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Worker profile identity fields are immutable';
  end if;

  if not public.is_admin() and not public.is_privileged_db_session() then
    if new.verification_status is distinct from old.verification_status
      or new.verified_at is distinct from old.verified_at
      or new.verified_by is distinct from old.verified_by then
      raise exception 'Only administrators may modify worker verification fields';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_worker_profiles_protect_verification on public.worker_profiles;
create trigger trg_worker_profiles_protect_verification
  before update on public.worker_profiles
  for each row execute function public.protect_worker_verification_fields();

drop policy if exists "Business owners or admins can update business without self-verifying"
  on public.businesses;

create policy "Business owners or admins can update business"
  on public.businesses for update
  to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create or replace function public.protect_business_verification_fields()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
    or new.created_at is distinct from old.created_at then
    raise exception 'Business identity fields are immutable';
  end if;

  if not public.is_admin() and not public.is_privileged_db_session() then
    if new.owner_id is distinct from old.owner_id
      or new.verification_status is distinct from old.verification_status
      or new.verified_at is distinct from old.verified_at
      or new.verified_by is distinct from old.verified_by then
      raise exception 'Only administrators may modify business ownership or verification fields';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_businesses_protect_verification on public.businesses;
create trigger trg_businesses_protect_verification
  before update on public.businesses
  for each row execute function public.protect_business_verification_fields();

-- =============================================================================
-- 3. FIX #6: PROTECT SENSITIVE BUSINESS FIELDS (registration_number, ETC.)
-- =============================================================================

drop policy if exists "Verified businesses are public and owners/admins see their own"
  on public.businesses;

-- Base table contains sensitive fields (registration_number, legal_name,
-- headquarters_address, verified_by) and is restricted to owners and admins.
create policy "Business owners and admins can view full business records"
  on public.businesses for select
  to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- Public marketplace view exposes only non-sensitive verified business details.
create or replace view public.public_businesses as
select
  b.id,
  b.brand_name,
  b.business_type,
  b.verification_status,
  b.verified_at,
  b.created_at
from public.businesses b
where b.verification_status = 'verified';

revoke all on public.public_businesses from public;
grant select on public.public_businesses to anon, authenticated;

-- Update channels & jobs policies to use SECURITY DEFINER business helpers so
-- public browsing continues working cleanly while public.businesses stays private.
drop policy if exists "Active channels of verified businesses are viewable"
  on public.channels;

create policy "Active channels of verified businesses are viewable"
  on public.channels for select
  to anon, authenticated
  using (
    (is_active = true and public.is_business_verified(business_id))
    or public.is_business_owner(business_id)
    or public.is_admin()
  );

drop policy if exists "Business owners can manage own channels"
  on public.channels;

create policy "Business owners can manage own channels"
  on public.channels for all
  to authenticated
  using (public.is_business_owner(business_id))
  with check (public.is_business_owner(business_id));

drop policy if exists "Open jobs are viewable by public and all jobs by owner or admin"
  on public.jobs;

create policy "Open jobs are viewable by public and all jobs by owner or admin"
  on public.jobs for select
  to anon, authenticated
  using (
    (
      status = 'open'
      and exists (
        select 1
        from public.channels c
        where c.id = jobs.channel_id
          and c.is_active = true
          and public.is_business_verified(c.business_id)
      )
    )
    or exists (
      select 1
      from public.channels c
      where c.id = jobs.channel_id
        and public.is_business_owner(c.business_id)
    )
    or public.is_admin()
  );

drop policy if exists "Business owners can manage jobs in own channels"
  on public.jobs;

create policy "Business owners can manage jobs in own channels"
  on public.jobs for all
  to authenticated
  using (
    exists (
      select 1
      from public.channels c
      where c.id = jobs.channel_id
        and public.is_business_owner(c.business_id)
    )
  )
  with check (
    exists (
      select 1
      from public.channels c
      where c.id = jobs.channel_id
        and public.is_business_owner(c.business_id)
    )
  );

-- =============================================================================
-- 4. FIX #2: HARDEN applications INSERT/UPDATE & STATE MACHINE
-- =============================================================================

-- Ensure self-application check works reliably even with private businesses RLS.
create or replace function public.enforce_no_self_application()
returns trigger
language plpgsql
security definer
set search_path = public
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

drop policy if exists "Applications visible to worker, job owner, or admin"
  on public.applications;

create policy "Applications visible to worker, job owner, or admin"
  on public.applications for select
  to authenticated
  using (
    worker_id = auth.uid()
    or public.is_job_owner(job_id)
    or public.is_admin()
  );

drop policy if exists "Workers can submit applications as pending"
  on public.applications;

create policy "Workers can submit applications as pending"
  on public.applications for insert
  to authenticated
  with check (
    worker_id = auth.uid()
    and status = 'pending'
    and agreed_pay_rate_amount is null
    and agreed_pay_rate_currency is null
    and agreed_pay_unit is null
    and agreed_schedule_summary is null
    and decided_at is null
    and public.is_job_open_for_application(job_id)
  );

drop policy if exists "Workers can withdraw own application and owners can decide"
  on public.applications;

create policy "Workers or job owners can update applications"
  on public.applications for update
  to authenticated
  using (
    worker_id = auth.uid()
    or public.is_job_owner(job_id)
    or public.is_admin()
  )
  with check (
    worker_id = auth.uid()
    or public.is_job_owner(job_id)
    or public.is_admin()
  );

create or replace function public.enforce_application_update_rules()
returns trigger
language plpgsql
as $$
declare
  v_job record;
  v_is_admin boolean;
begin
  -- Immutable core identifiers on every update
  if new.id is distinct from old.id
    or new.job_id is distinct from old.job_id
    or new.worker_id is distinct from old.worker_id
    or new.created_at is distinct from old.created_at then
    raise exception 'Application identifiers and timestamps are immutable';
  end if;

  select * into v_job from public.get_application_job_context(old.job_id);
  if not found then
    raise exception 'Referenced job does not exist';
  end if;

  v_is_admin := public.is_admin() or public.is_privileged_db_session();

  -- Once accepted, rejected, or withdrawn, an application is terminal.
  if old.status in ('accepted', 'rejected', 'withdrawn') then
    raise exception 'Terminal application status (%) cannot be modified', old.status;
  end if;

  if not v_is_admin then
    if auth.uid() = old.worker_id then
      -- Worker cannot alter agreed terms or decision timestamp
      if new.agreed_pay_rate_amount is distinct from old.agreed_pay_rate_amount
        or new.agreed_pay_rate_currency is distinct from old.agreed_pay_rate_currency
        or new.agreed_pay_unit is distinct from old.agreed_pay_unit
        or new.agreed_schedule_summary is distinct from old.agreed_schedule_summary
        or new.decided_at is distinct from old.decided_at then
        raise exception 'Workers cannot modify agreed terms or decision metadata';
      end if;

      if old.status = 'pending' and new.status not in ('pending', 'withdrawn') then
        raise exception 'Worker can only keep pending or withdraw a pending application';
      elsif old.status = 'shortlisted' and new.status <> 'withdrawn' then
        raise exception 'Worker can only withdraw a shortlisted application';
      end if;

      if new.status = 'withdrawn' then
        if new.cover_note is distinct from old.cover_note
          or new.availability_note is distinct from old.availability_note then
          raise exception 'Cannot alter notes while withdrawing an application';
        end if;
        new.decided_at := now();
      end if;

    elsif auth.uid() = v_job.owner_id then
      -- Employer cannot edit the worker's submission notes
      if new.cover_note is distinct from old.cover_note
        or new.availability_note is distinct from old.availability_note then
        raise exception 'Employers cannot alter applicant notes';
      end if;

      if old.status = 'pending'
        and new.status not in ('shortlisted', 'accepted', 'rejected') then
        raise exception 'Invalid employer transition from pending to %', new.status;
      elsif old.status = 'shortlisted'
        and new.status not in ('accepted', 'rejected') then
        raise exception 'Invalid employer transition from shortlisted to %', new.status;
      end if;

      if new.status = 'shortlisted' then
        if new.agreed_pay_rate_amount is not null
          or new.agreed_pay_rate_currency is not null
          or new.agreed_pay_unit is not null
          or new.agreed_schedule_summary is not null
          or new.decided_at is not null then
          raise exception 'Agreed terms cannot be finalized before acceptance';
        end if;
      elsif new.status = 'rejected' then
        if new.agreed_pay_rate_amount is not null
          or new.agreed_pay_rate_currency is not null
          or new.agreed_pay_unit is not null
          or new.agreed_schedule_summary is not null then
          raise exception 'Rejected applications cannot carry agreed terms';
        end if;
        new.decided_at := now();
      elsif new.status = 'accepted' then
        -- Populate agreed terms from authoritative job terms if omitted
        new.agreed_pay_rate_amount := coalesce(new.agreed_pay_rate_amount, v_job.pay_rate_amount);
        new.agreed_pay_rate_currency := coalesce(new.agreed_pay_rate_currency, v_job.pay_rate_currency);
        new.agreed_pay_unit := coalesce(new.agreed_pay_unit, v_job.pay_unit);
        new.agreed_schedule_summary := coalesce(
          nullif(trim(new.agreed_schedule_summary), ''),
          v_job.schedule_summary
        );

        if new.agreed_pay_rate_amount is null
          or new.agreed_pay_rate_amount <= 0
          or new.agreed_pay_rate_currency is null
          or new.agreed_pay_unit is null
          or new.agreed_schedule_summary is null
          or char_length(trim(new.agreed_schedule_summary)) = 0 then
          raise exception 'Accepted application must contain complete agreed employment terms';
        end if;

        new.decided_at := now();
      end if;
    else
      raise exception 'Unauthorized application update';
    end if;
  else
    -- Admin override still guarantees complete terms when moving to accepted
    if new.status = 'accepted' then
      new.agreed_pay_rate_amount := coalesce(new.agreed_pay_rate_amount, v_job.pay_rate_amount);
      new.agreed_pay_rate_currency := coalesce(new.agreed_pay_rate_currency, v_job.pay_rate_currency);
      new.agreed_pay_unit := coalesce(new.agreed_pay_unit, v_job.pay_unit);
      new.agreed_schedule_summary := coalesce(
        nullif(trim(new.agreed_schedule_summary), ''),
        v_job.schedule_summary
      );
      new.decided_at := coalesce(new.decided_at, now());
    elsif new.status in ('rejected', 'withdrawn') then
      new.decided_at := coalesce(new.decided_at, now());
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_applications_enforce_update on public.applications;
create trigger trg_applications_enforce_update
  before update on public.applications
  for each row execute function public.enforce_application_update_rules();

-- =============================================================================
-- 5. FIX #3 & #4: work_transactions SERVER DERIVATION, BILATERAL CONFIRMATION,
--    AND STATE MACHINE
-- =============================================================================

alter table public.work_transactions
  add column if not exists worker_completed_confirmed_at timestamptz,
  add column if not exists employer_completed_confirmed_at timestamptz,
  add column if not exists worker_cancel_requested_at timestamptz,
  add column if not exists employer_cancel_requested_at timestamptz,
  add column if not exists cancel_reason text,
  add column if not exists cancelled_at timestamptz;

alter table public.work_transactions
  drop constraint if exists work_transactions_cancel_reason_len;

alter table public.work_transactions
  add constraint work_transactions_cancel_reason_len check (
    cancel_reason is null or char_length(trim(cancel_reason)) between 5 and 500
  );

drop policy if exists "Employer can create transaction from accepted application"
  on public.work_transactions;

create policy "Employer can create transaction from accepted application"
  on public.work_transactions for insert
  to authenticated
  with check (public.is_application_job_owner(application_id));

-- Fix #4: Derive all transaction references, agreed terms, snapshot, and initial
-- lifecycle timestamps directly from the database (never trust client input).
create or replace function public.enforce_transaction_from_accepted_application()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app record;
begin
  select
    a.id as application_id,
    a.status as application_status,
    a.worker_id,
    a.agreed_pay_rate_amount,
    a.agreed_pay_rate_currency,
    a.agreed_pay_unit,
    a.agreed_schedule_summary,
    a.decided_at,
    j.id as job_id,
    j.title as job_title,
    j.role_type,
    j.employment_type,
    j.work_location,
    c.id as channel_id,
    c.name as channel_name,
    b.id as business_id,
    b.brand_name as business_brand_name,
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

  if v_app.agreed_pay_rate_amount is null
    or v_app.agreed_pay_rate_amount <= 0
    or v_app.agreed_pay_rate_currency is null
    or v_app.agreed_pay_unit is null
    or v_app.agreed_schedule_summary is null
    or char_length(trim(v_app.agreed_schedule_summary)) = 0 then
    raise exception 'Accepted application is missing verified agreed employment terms';
  end if;

  -- Authoritative server-side derivation (ignores arbitrary client payload)
  new.job_id := v_app.job_id;
  new.channel_id := v_app.channel_id;
  new.business_id := v_app.business_id;
  new.worker_id := v_app.worker_id;
  new.employer_id := v_app.employer_id;
  new.agreed_job_title := v_app.job_title;
  new.agreed_pay_rate_amount := v_app.agreed_pay_rate_amount;
  new.agreed_pay_rate_currency := v_app.agreed_pay_rate_currency;
  new.agreed_pay_unit := v_app.agreed_pay_unit;
  new.agreed_schedule_summary := v_app.agreed_schedule_summary;
  new.agreed_work_location := v_app.work_location;
  new.agreed_terms_snapshot := jsonb_build_object(
    'application_id', v_app.application_id,
    'job_id', v_app.job_id,
    'channel_id', v_app.channel_id,
    'channel_name', v_app.channel_name,
    'business_id', v_app.business_id,
    'business_brand_name', v_app.business_brand_name,
    'job_title', v_app.job_title,
    'role_type', v_app.role_type,
    'employment_type', v_app.employment_type,
    'pay_rate_amount', v_app.agreed_pay_rate_amount,
    'pay_rate_currency', v_app.agreed_pay_rate_currency,
    'pay_unit', v_app.agreed_pay_unit,
    'schedule_summary', v_app.agreed_schedule_summary,
    'work_location', v_app.work_location,
    'accepted_at', v_app.decided_at
  );

  -- Enforce clean initial lifecycle state
  new.status := 'active';
  new.started_at := now();
  new.completed_at := null;
  new.cancelled_at := null;
  new.worker_completed_confirmed_at := null;
  new.employer_completed_confirmed_at := null;
  new.worker_cancel_requested_at := null;
  new.employer_cancel_requested_at := null;
  new.cancel_reason := null;

  return new;
end;
$$;

-- Fix #3: Strict state machine & bilateral confirmation enforcement on UPDATE
create or replace function public.prevent_agreed_terms_mutation()
returns trigger
language plpgsql
as $$
declare
  v_is_admin boolean;
begin
  -- Original agreed employment terms, parties, and start timestamp are ALWAYS immutable.
  if new.id is distinct from old.id
    or new.application_id is distinct from old.application_id
    or new.job_id is distinct from old.job_id
    or new.channel_id is distinct from old.channel_id
    or new.business_id is distinct from old.business_id
    or new.worker_id is distinct from old.worker_id
    or new.employer_id is distinct from old.employer_id
    or new.agreed_job_title is distinct from old.agreed_job_title
    or new.agreed_pay_rate_amount is distinct from old.agreed_pay_rate_amount
    or new.agreed_pay_rate_currency is distinct from old.agreed_pay_rate_currency
    or new.agreed_pay_unit is distinct from old.agreed_pay_unit
    or new.agreed_schedule_summary is distinct from old.agreed_schedule_summary
    or new.agreed_work_location is distinct from old.agreed_work_location
    or new.agreed_terms_snapshot is distinct from old.agreed_terms_snapshot
    or new.created_at is distinct from old.created_at
    or new.started_at is distinct from old.started_at then
    raise exception 'Agreed employment terms, parties, and start timestamp are immutable';
  end if;

  -- Direct tampering with completion/cancellation timestamps is forbidden.
  if new.completed_at is distinct from old.completed_at
    or new.cancelled_at is distinct from old.cancelled_at then
    raise exception 'Completion and cancellation timestamps are system-managed';
  end if;

  v_is_admin := public.is_admin() or public.is_privileged_db_session();

  if v_is_admin then
    -- Admins/system transitions (e.g., dispute opening via trigger or dispute resolution)
    if new.status is distinct from old.status then
      if old.status = 'active' and new.status in ('cancelled', 'disputed') then
        if new.status = 'cancelled' then
          new.cancelled_at := now();
        end if;
      elsif old.status = 'completed' and new.status = 'disputed' then
        null;
      elsif old.status = 'disputed' and new.status in ('completed', 'cancelled') then
        if new.status = 'completed' then
          new.completed_at := coalesce(old.completed_at, now());
        else
          new.cancelled_at := now();
        end if;
      else
        raise exception 'Invalid administrative transaction transition from % to %', old.status, new.status;
      end if;
    end if;

    return new;
  end if;

  -- Non-admin participant rules:
  if old.status <> 'active' then
    raise exception 'Participants cannot modify a transaction in % state', old.status;
  end if;

  if auth.uid() = old.worker_id then
    -- Worker cannot alter employer confirmation fields
    if new.employer_completed_confirmed_at is distinct from old.employer_completed_confirmed_at
      or new.employer_cancel_requested_at is distinct from old.employer_cancel_requested_at then
      raise exception 'Workers cannot alter employer confirmation timestamps';
    end if;

    -- Worker completion confirmation (one-way: NULL -> now())
    if new.worker_completed_confirmed_at is distinct from old.worker_completed_confirmed_at then
      if old.worker_completed_confirmed_at is not null or new.worker_completed_confirmed_at is null then
        raise exception 'Completion confirmation cannot be revoked or forged';
      end if;
      new.worker_completed_confirmed_at := now();
    end if;

    -- Worker cancellation request (one-way: NULL -> now())
    if new.worker_cancel_requested_at is distinct from old.worker_cancel_requested_at then
      if old.worker_cancel_requested_at is not null or new.worker_cancel_requested_at is null then
        raise exception 'Cancellation request cannot be revoked or forged';
      end if;
      new.worker_cancel_requested_at := now();
    end if;

  elsif auth.uid() = old.employer_id then
    -- Employer cannot alter worker confirmation fields
    if new.worker_completed_confirmed_at is distinct from old.worker_completed_confirmed_at
      or new.worker_cancel_requested_at is distinct from old.worker_cancel_requested_at then
      raise exception 'Employers cannot alter worker confirmation timestamps';
    end if;

    if new.employer_completed_confirmed_at is distinct from old.employer_completed_confirmed_at then
      if old.employer_completed_confirmed_at is not null or new.employer_completed_confirmed_at is null then
        raise exception 'Completion confirmation cannot be revoked or forged';
      end if;
      new.employer_completed_confirmed_at := now();
    end if;

    if new.employer_cancel_requested_at is distinct from old.employer_cancel_requested_at then
      if old.employer_cancel_requested_at is not null or new.employer_cancel_requested_at is null then
        raise exception 'Cancellation request cannot be revoked or forged';
      end if;
      new.employer_cancel_requested_at := now();
    end if;
  else
    raise exception 'Only transaction participants may update confirmation state';
  end if;

  -- Prevent contradictory confirmation by the same party
  if (new.worker_completed_confirmed_at is not null and new.worker_cancel_requested_at is not null)
    or (new.employer_completed_confirmed_at is not null and new.employer_cancel_requested_at is not null) then
    raise exception 'A participant cannot both confirm completion and request cancellation';
  end if;

  -- Protect cancel_reason from being overwritten once recorded
  if new.cancel_reason is distinct from old.cancel_reason then
    if old.cancel_reason is not null then
      raise exception 'Existing cancellation reason cannot be overwritten';
    end if;
    if new.worker_cancel_requested_at is null and new.employer_cancel_requested_at is null then
      raise exception 'Cancellation reason requires a cancellation request';
    end if;
  end if;

  -- Participants cannot jump directly to disputed without filing a dispute record
  if new.status = 'disputed' then
    raise exception 'Transactions move to disputed only when a dispute report is filed';
  end if;

  -- Automatic bilateral state promotion
  if new.worker_completed_confirmed_at is not null
    and new.employer_completed_confirmed_at is not null then
    new.status := 'completed';
    new.completed_at := now();
  elsif new.worker_cancel_requested_at is not null
    and new.employer_cancel_requested_at is not null then
    new.status := 'cancelled';
    new.cancelled_at := now();
  elsif new.status <> 'active' then
    raise exception 'Bilateral confirmation from both worker and employer is required to change transaction status';
  end if;

  return new;
end;
$$;

-- Disputes: only file against active or completed transactions; transition transaction via trigger.
drop policy if exists "Transaction participant can file a dispute" on public.disputes;

create policy "Transaction participant can file a dispute"
  on public.disputes for insert
  to authenticated
  with check (
    reporter_id = auth.uid()
    and status = 'submitted'
    and resolution_note is null
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1
      from public.work_transactions wt
      where wt.id = disputes.transaction_id
        and wt.status in ('active', 'completed')
        and (
          (wt.worker_id = auth.uid() and wt.employer_id = disputes.reported_party_id)
          or (wt.employer_id = auth.uid() and wt.worker_id = disputes.reported_party_id)
        )
    )
  );

create or replace function public.sync_transaction_on_dispute_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.work_transactions
  set status = 'disputed'
  where id = new.transaction_id
    and status in ('active', 'completed');

  return new;
end;
$$;

drop trigger if exists trg_disputes_mark_transaction_disputed on public.disputes;
create trigger trg_disputes_mark_transaction_disputed
  after insert on public.disputes
  for each row execute function public.sync_transaction_on_dispute_insert();

create or replace function public.protect_dispute_immutable_fields()
returns trigger
language plpgsql
as $$
begin
  if new.id is distinct from old.id
    or new.transaction_id is distinct from old.transaction_id
    or new.reporter_id is distinct from old.reporter_id
    or new.reported_party_id is distinct from old.reported_party_id
    or new.category is distinct from old.category
    or new.summary is distinct from old.summary
    or new.created_at is distinct from old.created_at then
    raise exception 'Dispute report facts and parties are immutable';
  end if;

  new.reviewed_by := coalesce(new.reviewed_by, auth.uid());
  new.reviewed_at := coalesce(new.reviewed_at, now());
  return new;
end;
$$;

drop trigger if exists trg_disputes_protect_immutable on public.disputes;
create trigger trg_disputes_protect_immutable
  before update on public.disputes
  for each row execute function public.protect_dispute_immutable_fields();

-- Ensure feedback participant trigger works reliably with RLS
create or replace function public.enforce_feedback_participant()
returns trigger
language plpgsql
security definer
set search_path = public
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

-- =============================================================================
-- 6. FIX #5: VERIFICATION REQUESTS BUSINESS OWNERSHIP VALIDATION
-- =============================================================================

drop policy if exists "Users can submit verification requests as pending"
  on public.verification_requests;

create policy "Users can submit own verification requests for owned resources"
  on public.verification_requests for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and review_note is null
    and (
      (target_type <> 'business_registration' and business_id is null)
      or (
        target_type = 'business_registration'
        and business_id is not null
        and public.is_business_owner(business_id, auth.uid())
      )
    )
  );

create or replace function public.enforce_verification_request_rules()
returns trigger
language plpgsql
as $$
begin
  if tg_op = 'INSERT' then
    if new.target_type = 'business_registration' then
      if new.business_id is null or not public.is_business_owner(new.business_id, new.user_id) then
        raise exception 'User may only request verification for a business they own';
      end if;
    elsif new.business_id is not null then
      raise exception 'Non-business verification requests must not reference a business_id';
    end if;

    new.status := 'pending';
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := null;
    return new;
  end if;

  -- UPDATE (admin only via RLS)
  if new.id is distinct from old.id
    or new.user_id is distinct from old.user_id
    or new.business_id is distinct from old.business_id
    or new.target_type is distinct from old.target_type
    or new.created_at is distinct from old.created_at then
    raise exception 'Verification request subject fields are immutable';
  end if;

  if new.status is distinct from old.status and new.status in ('verified', 'rejected') then
    new.reviewed_by := coalesce(new.reviewed_by, auth.uid());
    new.reviewed_at := coalesce(new.reviewed_at, now());
  end if;

  return new;
end;
$$;

drop trigger if exists trg_verification_requests_rules on public.verification_requests;
create trigger trg_verification_requests_rules
  before insert or update on public.verification_requests
  for each row execute function public.enforce_verification_request_rules();

-- =============================================================================
-- 7. FIX #7: STORAGE AUTHORIZATION HELPERS & DISPUTE EVIDENCE PATH BINDING
-- =============================================================================

create or replace function public.try_parse_uuid(p_value text)
returns uuid
language plpgsql
immutable
as $$
begin
  if p_value is null or p_value !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;
  return p_value::uuid;
end;
$$;

-- Validates upload access to `dispute-evidence/<dispute_id>/<uploader_id>/<filename>`
create or replace function public.can_upload_dispute_evidence(
  p_object_name text,
  p_user_id uuid default auth.uid()
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_parts text[];
  v_dispute_id uuid;
  v_uploader_id uuid;
  v_filename text;
begin
  if p_user_id is null or p_object_name is null then
    return false;
  end if;

  v_parts := string_to_array(p_object_name, '/');
  if array_length(v_parts, 1) <> 3 then
    return false;
  end if;

  v_dispute_id := public.try_parse_uuid(v_parts[1]);
  v_uploader_id := public.try_parse_uuid(v_parts[2]);
  v_filename := v_parts[3];

  if v_dispute_id is null
    or v_uploader_id is null
    or v_uploader_id <> p_user_id
    or v_filename is null
    or char_length(trim(v_filename)) = 0
    or position('..' in v_filename) > 0 then
    return false;
  end if;

  return exists (
    select 1
    from public.disputes d
    where d.id = v_dispute_id
      and d.status in ('submitted', 'under_review')
      and (d.reporter_id = p_user_id or d.reported_party_id = p_user_id)
  );
end;
$$;

-- Validates read access to `dispute-evidence/<dispute_id>/<uploader_id>/<filename>`
create or replace function public.can_read_dispute_evidence(
  p_object_name text,
  p_user_id uuid default auth.uid()
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_parts text[];
  v_dispute_id uuid;
  v_uploader_id uuid;
begin
  if p_user_id is null or p_object_name is null then
    return false;
  end if;

  if exists (select 1 from public.admin_accounts aa where aa.user_id = p_user_id) then
    return true;
  end if;

  v_parts := string_to_array(p_object_name, '/');
  if array_length(v_parts, 1) <> 3 then
    return false;
  end if;

  v_dispute_id := public.try_parse_uuid(v_parts[1]);
  v_uploader_id := public.try_parse_uuid(v_parts[2]);

  if v_dispute_id is null or v_uploader_id is null or v_uploader_id <> p_user_id then
    return false;
  end if;

  return exists (
    select 1
    from public.disputes d
    where d.id = v_dispute_id
      and (d.reporter_id = p_user_id or d.reported_party_id = p_user_id)
  );
end;
$$;

-- Validates upload access to `verification-documents/<user_id>/<request_id>/<filename>`
create or replace function public.can_upload_verification_document(
  p_object_name text,
  p_user_id uuid default auth.uid()
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_parts text[];
  v_owner_id uuid;
  v_request_id uuid;
  v_filename text;
begin
  if p_user_id is null or p_object_name is null then
    return false;
  end if;

  v_parts := string_to_array(p_object_name, '/');
  if array_length(v_parts, 1) <> 3 then
    return false;
  end if;

  v_owner_id := public.try_parse_uuid(v_parts[1]);
  v_request_id := public.try_parse_uuid(v_parts[2]);
  v_filename := v_parts[3];

  if v_owner_id is null
    or v_request_id is null
    or v_owner_id <> p_user_id
    or v_filename is null
    or char_length(trim(v_filename)) = 0
    or position('..' in v_filename) > 0 then
    return false;
  end if;

  return exists (
    select 1
    from public.verification_requests vr
    where vr.id = v_request_id
      and vr.user_id = p_user_id
      and vr.status = 'pending'
      and (
        vr.target_type <> 'business_registration'
        or exists (
          select 1
          from public.businesses b
          where b.id = vr.business_id
            and b.owner_id = p_user_id
        )
      )
  );
end;
$$;

-- Validates read access to `verification-documents/<user_id>/<request_id>/<filename>`
create or replace function public.can_read_verification_document(
  p_object_name text,
  p_user_id uuid default auth.uid()
)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_parts text[];
  v_owner_id uuid;
  v_request_id uuid;
begin
  if p_user_id is null or p_object_name is null then
    return false;
  end if;

  if exists (select 1 from public.admin_accounts aa where aa.user_id = p_user_id) then
    return true;
  end if;

  v_parts := string_to_array(p_object_name, '/');
  if array_length(v_parts, 1) <> 3 then
    return false;
  end if;

  v_owner_id := public.try_parse_uuid(v_parts[1]);
  v_request_id := public.try_parse_uuid(v_parts[2]);

  if v_owner_id is null or v_request_id is null or v_owner_id <> p_user_id then
    return false;
  end if;

  return exists (
    select 1
    from public.verification_requests vr
    where vr.id = v_request_id
      and vr.user_id = p_user_id
  );
end;
$$;

-- Bind dispute_evidence metadata inserts tightly to active disputes & canonical path prefix
drop policy if exists "Dispute participant can attach private evidence"
  on public.dispute_evidence;

create policy "Dispute participant can attach private evidence"
  on public.dispute_evidence for insert
  to authenticated
  with check (
    uploaded_by = auth.uid()
    and public.can_upload_dispute_evidence(storage_object_path, auth.uid())
    and split_part(storage_object_path, '/', 1) = dispute_id::text
    and split_part(storage_object_path, '/', 2) = auth.uid()::text
  );
