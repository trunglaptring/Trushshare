# Database Architecture Proposal

This document describes the initial PostgreSQL + Supabase Auth + Supabase Storage schema for the **F&B Workforce Marketplace**, aligned with the business and security rules in [AGENTS.md](../AGENTS.md).

Migration files (review before applying via `supabase db push` — no SQL has been executed yet):

1. [20261205000001_initial_schema.sql](../supabase/migrations/20261205000001_initial_schema.sql) — base enums, tables, indexes, and initial RLS.
2. [20261205000002_security_and_state_hardening.sql](../supabase/migrations/20261205000002_security_and_state_hardening.sql) — eliminates recursive RLS, protects sensitive business fields via `public_businesses`, enforces application and transaction state machines with bilateral confirmation, derives transactions authoritatively from database records, validates `verification_requests` ownership, and adds Storage authorization helpers.
3. [20261205000003_storage_buckets_and_rls.sql](../supabase/migrations/20261205000003_storage_buckets_and_rls.sql) — provisions the private `dispute-evidence` and `verification-documents` buckets and binds `storage.objects` RLS policies to actual `dispute_id`, `request_id`, and participant ownership.

Verification test script: [security_and_state_tests.sql](../supabase/tests/security_and_state_tests.sql).

---

## 1. Design Principles

1. **Dual-role participation**: Every authenticated user starts with a `profiles` row and may optionally maintain a `worker_profiles` record and/or own one or more `businesses`.
2. **Privacy by table & view separation**:
   - Public-safe user identity attributes live in `profiles`; sensitive contact details (`phone`, `contact_email`) live in `user_private_contacts` with strict RLS.
   - `businesses` holds sensitive fields (`registration_number`, `legal_name`, `headquarters_address`, `verified_by`) restricted to the owning user and admins; marketplace discovery queries the `public_businesses` view (`id`, `brand_name`, `business_type`, `verification_status`, `verified_at`, `created_at`).
3. **No ranking or trust scores**: `feedbacks` records factual qualitative checks (`work_completed_as_agreed`, `communication_clear`, `would_work_again`, `comment`) with zero numeric ratings or aggregate ranking columns.
4. **Immutable employment terms & bilateral state transitions**:
   - `work_transactions` derives all terms and parties directly from the accepted `applications` and `jobs` rows in the database (ignoring client-supplied snapshots).
   - Completion (`completed`) and cancellation (`cancelled`) require bilateral confirmation timestamps from both worker and employer (or admin resolution).
5. **Privilege isolation & non-recursive RLS**: Administrative privileges reside in `admin_accounts` with zero client-writable policies. Cross-table RLS checks use `SECURITY DEFINER` helper functions (`SET search_path = public`), and column immutability is enforced in `BEFORE UPDATE` triggers rather than self-referential subqueries inside RLS policies.

---

## 2. Entity-Relationship Overview

```text
auth.users (Supabase Auth)
  ├── 1:1 ── admin_accounts (server/migration-provisioned only)
  └── 1:1 ── profiles
               ├── 1:1 ── user_private_contacts (strictly gated)
               ├── 1:1 ── worker_profiles
               ├── 1:N ── businesses (private to owner & admin) ──> public_businesses (verified marketplace view)
               │            └── 1:N ── channels (stores/branches)
               │                         └── 1:N ── jobs
               │                                      └── 1:N ── applications (worker_id -> worker_profiles)
               │                                                   └── 0..1 ── work_transactions
               │                                                                ├── 0..2 ── feedbacks
               │                                                                └── 0..N ── disputes
               │                                                                             └── 0..N ── dispute_evidence
               └── 1:N ── verification_requests
```

---

## 3. State Machines

### `applications.status`
- **Worker**:
  - `pending` → `pending` (edit notes) or `withdrawn`
  - `shortlisted` → `withdrawn`
  - Cannot alter `agreed_*` fields, `decided_at`, `job_id`, or `worker_id`.
- **Owning Employer**:
  - `pending` → `shortlisted`, `accepted`, `rejected`
  - `shortlisted` → `accepted`, `rejected`
  - Cannot edit `cover_note` or `availability_note`. Acceptance freezes agreed terms (defaulting from `jobs` if omitted).
- **Terminal states**: `accepted`, `rejected`, `withdrawn` cannot be reverted.

### `work_transactions.status`
- Created strictly from an `accepted` application via `BEFORE INSERT` trigger deriving all fields from DB truth (`status = 'active'`, `started_at = now()`).
- **Participants**:
  - Cannot directly change `status`, `started_at`, `completed_at`, `cancelled_at`, or `agreed_*` fields.
  - Record their own one-way confirmation (`worker_completed_confirmed_at` / `employer_completed_confirmed_at`, or `worker_cancel_requested_at` / `employer_cancel_requested_at`).
  - Once **both** parties confirm completion → auto-transitions `active` → `completed` and sets `completed_at`.
  - Once **both** parties request cancellation → auto-transitions `active` → `cancelled` and sets `cancelled_at`.
- **Disputes**:
  - Filing a `disputes` row on an `active` or `completed` transaction automatically transitions the transaction to `disputed` via `AFTER INSERT` trigger.
  - Only admins (`public.is_admin()`) may transition `disputed` → `completed` or `cancelled`.

---

## 4. Row Level Security (RLS) & Storage Summary

RLS is enabled on **all 14 tables** and **`storage.objects`**:

- **`worker_profiles` & `businesses` UPDATE**: Non-recursive RLS (`owner`/`user_id` or `is_admin()`); verification and ownership fields protected by `BEFORE UPDATE` triggers.
- **`businesses` SELECT**: Owner and admin only; public marketplace reads verified rows through `public.public_businesses` (no `registration_number`, `legal_name`, `headquarters_address`, or `verified_by`).
- **`verification_requests` INSERT**: Enforces `business_id` ownership (`public.is_business_owner(business_id, auth.uid())`) when `target_type = 'business_registration'`.
- **Supabase Storage (`20261205000003_storage_buckets_and_rls.sql`)**:
  - `dispute-evidence` (`public = false`, 10 MiB max): path `<dispute_id>/<uploader_user_id>/<filename>`, validated via `can_upload_dispute_evidence` / `can_read_dispute_evidence` against `public.disputes`.
  - `verification-documents` (`public = false`, 10 MiB max): path `<user_id>/<request_id>/<filename>`, validated via `can_upload_verification_document` / `can_read_verification_document` against `public.verification_requests` and `public.businesses`.
