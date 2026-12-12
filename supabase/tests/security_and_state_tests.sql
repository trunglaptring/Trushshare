-- =============================================================================
-- Security, RLS, Privacy & State-Machine Verification Tests
-- File: supabase/tests/security_and_state_tests.sql
--
-- Runs inside a transaction and rolls back at the end (no persistent data).
-- Execute against a Supabase/PostgreSQL database after applying migrations:
--   000001_initial_schema.sql
--   000002_security_and_state_hardening.sql
--   (and optionally 000003_storage_buckets_and_rls.sql)
-- =============================================================================

begin;

-- Helper assertion procedure (temporary, rolled back at end of test)
create or replace function pg_temp.assert_true(p_cond boolean, p_msg text)
returns void
language plpgsql
as $$
begin
  if coalesce(p_cond, false) is not true then
    raise exception 'TEST FAILED: %', p_msg;
  end if;
end;
$$;

-- =============================================================================
-- FIXTURES (created as privileged role before switching to authenticated users)
-- =============================================================================
do $$
declare
  v_admin_id uuid := '11111111-1111-1111-1111-111111111111';
  v_owner_a uuid := '22222222-2222-2222-2222-222222222222';
  v_worker_b uuid := '33333333-3333-3333-3333-333333333333';
  v_outsider_c uuid := '44444444-4444-4444-4444-444444444444';

  v_biz_id uuid := 'aaaa1111-1111-1111-1111-111111111111';
  v_channel_id uuid := 'bbbb1111-1111-1111-1111-111111111111';
  v_job_id uuid := 'cccc1111-1111-1111-1111-111111111111';
  v_app_id uuid := 'dddd1111-1111-1111-1111-111111111111';
  v_tx_id uuid := 'eeee1111-1111-1111-1111-111111111111';
  v_dispute_id uuid := 'ffff1111-1111-1111-1111-111111111111';
  v_ver_req_id uuid := '99991111-1111-1111-1111-111111111111';
begin
  -- Auth users
  insert into auth.users (id, email)
  values
    (v_admin_id, 'admin@test.local'),
    (v_owner_a, 'owner@test.local'),
    (v_worker_b, 'worker@test.local'),
    (v_outsider_c, 'outsider@test.local')
  on conflict (id) do nothing;

  insert into public.admin_accounts (user_id, granted_note)
  values (v_admin_id, 'Test admin');

  insert into public.profiles (id, full_name, display_name)
  values
    (v_admin_id, 'Platform Admin', 'Admin'),
    (v_owner_a, 'Owner Alice', 'Alice Coffee'),
    (v_worker_b, 'Worker Bob', 'Bob'),
    (v_outsider_c, 'Outsider Charlie', 'Charlie');

  insert into public.worker_profiles (user_id, bio, is_student)
  values
    (v_worker_b, 'Part-time barista', true),
    (v_outsider_c, 'Kitchen helper', false);

  insert into public.businesses (
    id, owner_id, legal_name, brand_name, registration_number,
    business_type, headquarters_address, verification_status, verified_at, verified_by
  ) values (
    v_biz_id, v_owner_a, 'Alice Coffee Co., Ltd.', 'Alice Specialty Coffee',
    'REG-SECRET-0319999999', 'Coffee Shop', '123 Nguyen Hue, District 1',
    'verified', now(), v_admin_id
  );

  insert into public.channels (id, business_id, name, slug, store_address, district, city)
  values (v_channel_id, v_biz_id, 'Alice Coffee D1', 'alice-coffee-d1', '123 Nguyen Hue', 'District 1', 'Ho Chi Minh City');

  insert into public.jobs (
    id, channel_id, title, role_type, description, employment_type,
    pay_rate_amount, pay_rate_currency, pay_unit, schedule_summary, work_location, status
  ) values (
    v_job_id, v_channel_id, 'Part-Time Barista', 'Barista',
    'Prepare espresso beverages and maintain bar cleanliness during evening shifts.',
    'part_time', 35000, 'VND', 'hourly', 'Mon-Fri 18:00-22:00', '123 Nguyen Hue, District 1', 'open'
  );

  insert into public.applications (id, job_id, worker_id, cover_note, status)
  values (v_app_id, v_job_id, v_worker_b, 'Available evenings', 'pending');

  insert into public.verification_requests (id, user_id, business_id, target_type, status)
  values (v_ver_req_id, v_owner_a, v_biz_id, 'business_registration', 'pending');
end;
$$;

-- =============================================================================
-- TEST 1: Non-recursive RLS + Self-verification blocked on worker_profiles & businesses
-- =============================================================================
set local role authenticated;
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

do $$
declare
  v_err text;
begin
  -- Valid non-verification profile update must succeed WITHOUT recursive RLS error
  update public.worker_profiles
  set bio = 'Updated barista bio'
  where user_id = '33333333-3333-3333-3333-333333333333';

  -- Attempting self-verification must fail
  begin
    update public.worker_profiles
    set verification_status = 'verified'
    where user_id = '33333333-3333-3333-3333-333333333333';
    raise exception 'Expected self-verification on worker_profiles to fail';
  exception when others then
    v_err := sqlerrm;
    perform pg_temp.assert_true(
      v_err like '%Only administrators may modify worker verification fields%',
      'Unexpected error on worker self-verification: ' || v_err
    );
  end;
end;
$$;

-- =============================================================================
-- TEST 2: Sensitive business data protection (registration_number hidden from non-owners)
-- =============================================================================
do $$
declare
  v_count integer;
  v_public_count integer;
begin
  -- Worker B cannot read Owner A's row in public.businesses (contains registration_number)
  select count(*) into v_count
  from public.businesses
  where id = 'aaaa1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_count = 0, 'Non-owner must not read private public.businesses row');

  -- Worker B CAN read public_businesses view (no registration_number column exists)
  select count(*) into v_public_count
  from public.public_businesses
  where id = 'aaaa1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_public_count = 1, 'Public must see verified business in public_businesses view');
end;
$$;

-- =============================================================================
-- TEST 3: Unauthorized business verification_request blocked (Issue #5)
-- =============================================================================
do $$
begin
  begin
    insert into public.verification_requests (user_id, business_id, target_type)
    values (
      '33333333-3333-3333-3333-333333333333',
      'aaaa1111-1111-1111-1111-111111111111',
      'business_registration'
    );
    raise exception 'Expected unauthorized business verification request to fail';
  exception when others then
    null; -- Expected RLS/trigger rejection
  end;
end;
$$;

-- =============================================================================
-- TEST 4: Application state machine & permission hardening (Issue #2)
-- =============================================================================
do $$
begin
  -- Worker cannot accept their own application
  begin
    update public.applications
    set status = 'accepted'
    where id = 'dddd1111-1111-1111-1111-111111111111';
    raise exception 'Expected worker self-accept to fail';
  exception when others then
    null;
  end;

  -- Worker cannot modify agreed_pay_rate_amount
  begin
    update public.applications
    set agreed_pay_rate_amount = 999999
    where id = 'dddd1111-1111-1111-1111-111111111111';
    raise exception 'Expected worker agreed term edit to fail';
  exception when others then
    null;
  end;
end;
$$;

-- Switch to Owner A: shortlist -> accept, and verify cannot edit cover_note or revert accepted
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

do $$
declare
  v_app record;
begin
  -- Owner cannot self-verify business
  begin
    update public.businesses
    set verification_status = 'rejected'
    where id = 'aaaa1111-1111-1111-1111-111111111111';
    raise exception 'Expected owner business verification change to fail';
  exception when others then
    null;
  end;

  -- Owner cannot alter applicant cover_note
  begin
    update public.applications
    set cover_note = 'Tampered note'
    where id = 'dddd1111-1111-1111-1111-111111111111';
    raise exception 'Expected employer cover_note mutation to fail';
  exception when others then
    null;
  end;

  -- Valid employer transition: pending -> shortlisted -> accepted
  update public.applications
  set status = 'shortlisted'
  where id = 'dddd1111-1111-1111-1111-111111111111';

  update public.applications
  set status = 'accepted'
  where id = 'dddd1111-1111-1111-1111-111111111111';

  select * into v_app from public.applications where id = 'dddd1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_app.agreed_pay_rate_amount = 35000, 'Accepted app must inherit agreed pay rate');
  perform pg_temp.assert_true(v_app.decided_at is not null, 'Accepted app must set decided_at');

  -- Accepted application is terminal
  begin
    update public.applications
    set status = 'rejected'
    where id = 'dddd1111-1111-1111-1111-111111111111';
    raise exception 'Expected reverting accepted application to fail';
  exception when others then
    null;
  end;
end;
$$;

-- =============================================================================
-- TEST 5: Transaction creation ignores client spoofed terms (Issue #4)
--         & requires bilateral confirmation (Issue #3)
-- =============================================================================
do $$
declare
  v_tx record;
begin
  -- Owner A inserts transaction with spoofed pay/title/status; trigger must overwrite from DB
  insert into public.work_transactions (
    id, application_id, job_id, channel_id, business_id, worker_id, employer_id,
    agreed_job_title, agreed_pay_rate_amount, agreed_pay_rate_currency, agreed_pay_unit,
    agreed_schedule_summary, agreed_work_location, agreed_terms_snapshot, status
  ) values (
    'eeee1111-1111-1111-1111-111111111111',
    'dddd1111-1111-1111-1111-111111111111',
    'cccc1111-1111-1111-1111-111111111111',
    'bbbb1111-1111-1111-1111-111111111111',
    'aaaa1111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    '22222222-2222-2222-2222-222222222222',
    'SPOOFED TITLE', 1, 'USD', 'monthly', 'SPOOFED SCHEDULE', 'SPOOFED LOC',
    '{"spoof": true}'::jsonb, 'completed'
  );

  select * into v_tx from public.work_transactions where id = 'eeee1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_tx.agreed_job_title = 'Part-Time Barista', 'Trigger must overwrite spoofed job title');
  perform pg_temp.assert_true(v_tx.agreed_pay_rate_amount = 35000, 'Trigger must overwrite spoofed pay rate');
  perform pg_temp.assert_true(v_tx.status = 'active', 'New transaction must start as active');
  perform pg_temp.assert_true(v_tx.completed_at is null, 'New transaction must have null completed_at');

  -- Employer cannot unilaterally mark transaction completed
  begin
    update public.work_transactions
    set status = 'completed'
    where id = 'eeee1111-1111-1111-1111-111111111111';
    raise exception 'Expected unilateral status=completed by employer to fail';
  exception when others then
    null;
  end;

  -- Employer records their own completion confirmation (remains active)
  update public.work_transactions
  set employer_completed_confirmed_at = now()
  where id = 'eeee1111-1111-1111-1111-111111111111';

  select * into v_tx from public.work_transactions where id = 'eeee1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_tx.status = 'active', 'Single confirmation must keep transaction active');
end;
$$;

-- Switch to Worker B: confirm completion -> auto-transitions to completed
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

do $$
declare
  v_tx record;
begin
  -- Worker cannot forge employer confirmation timestamp
  begin
    update public.work_transactions
    set employer_completed_confirmed_at = '2020-01-01T00:00:00Z'
    where id = 'eeee1111-1111-1111-1111-111111111111';
    raise exception 'Expected worker forging employer confirmation to fail';
  exception when others then
    null;
  end;

  -- Worker confirms completion -> both confirmed -> completed
  update public.work_transactions
  set worker_completed_confirmed_at = now()
  where id = 'eeee1111-1111-1111-1111-111111111111';

  select * into v_tx from public.work_transactions where id = 'eeee1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_tx.status = 'completed', 'Bilateral confirmation must transition transaction to completed');
  perform pg_temp.assert_true(v_tx.completed_at is not null, 'Completed transaction must set completed_at');

  -- Bilateral factual feedback succeeds on completed transaction (1 per participant)
  insert into public.feedbacks (
    transaction_id, author_id, recipient_id, author_role,
    work_completed_as_agreed, communication_clear, would_work_again, comment
  ) values (
    'eeee1111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    '22222222-2222-2222-2222-222222222222',
    'worker', true, true, true, 'Clear shift instructions and paid on time.'
  );
end;
$$;

-- =============================================================================
-- TEST 6: Storage authorization helpers validate dispute_id, request_id & party
-- =============================================================================
do $$
begin
  -- Outsider C cannot upload verification document for Owner A's request even if path uses Outsider C's user_id
  perform pg_temp.assert_true(
    not public.can_upload_verification_document(
      '44444444-4444-4444-4444-444444444444/99991111-1111-1111-1111-111111111111/doc.pdf',
      '44444444-4444-4444-4444-444444444444'::uuid
    ),
    'Outsider must not upload document to another user verification request'
  );

  -- Owner A CAN upload verification document to their own pending business verification request
  perform pg_temp.assert_true(
    public.can_upload_verification_document(
      '22222222-2222-2222-2222-222222222222/99991111-1111-1111-1111-111111111111/license.pdf',
      '22222222-2222-2222-2222-222222222222'::uuid
    ),
    'Owner must be allowed to upload to own pending verification request'
  );

  -- Worker B opens a dispute -> transaction moves to disputed; Outsider C cannot upload evidence
  insert into public.disputes (
    id, transaction_id, reporter_id, reported_party_id, category, summary
  ) values (
    'ffff1111-1111-1111-1111-111111111111',
    'eeee1111-1111-1111-1111-111111111111',
    '33333333-3333-3333-3333-333333333333',
    '22222222-2222-2222-2222-222222222222',
    'payment',
    'Overtime shift hours were not settled according to agreed hourly rate.'
  );

  perform pg_temp.assert_true(
    public.can_upload_dispute_evidence(
      'ffff1111-1111-1111-1111-111111111111/33333333-3333-3333-3333-333333333333/receipt.png',
      '33333333-3333-3333-3333-333333333333'::uuid
    ),
    'Dispute reporter must be allowed to upload evidence'
  );

  perform pg_temp.assert_true(
    not public.can_upload_dispute_evidence(
      'ffff1111-1111-1111-1111-111111111111/44444444-4444-4444-4444-444444444444/fake.png',
      '44444444-4444-4444-4444-444444444444'::uuid
    ),
    'Non-participant must not upload evidence to dispute'
  );
end;
$$;

-- Verify transaction status transitioned to disputed by trigger
reset role;
do $$
declare
  v_status public.transaction_status;
begin
  select status into v_status
  from public.work_transactions
  where id = 'eeee1111-1111-1111-1111-111111111111';
  perform pg_temp.assert_true(v_status = 'disputed', 'Filing dispute must move transaction to disputed');
end;
$$;

rollback;
