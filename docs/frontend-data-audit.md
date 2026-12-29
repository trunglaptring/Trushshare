# Frontend Data Architecture Audit

As of 2026-12-29, the frontend uses only the [Supabase repository](../src/lib/data/supabase-marketplace-repository.ts). The initial state contains an anonymous guest and empty collections. The app no longer reads browser fixtures or offers a reset button. Shared [types](../src/lib/data/marketplace-types.ts) and [formatters](../src/lib/data/marketplace-format.ts) live in the data layer.

The audit below describes the previous implementation. References to removed modules are historical.

---

## 1. Mock & Static Data Inventory

All domain mock data is centralized in [src/lib/demo/marketplace-data.ts](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/lib/demo/marketplace-data.ts) (`INITIAL_DEMO_STATE`), seeded with:

- `account` (`DemoUserAccount`): dual-role demo user (`demo-user-01`, `Nguyễn Minh Anh`), private contact fields, `activeRole`.
- `workerProfiles` (`DemoWorkerProfile[]`): 3 sample F&B worker profiles (`demo-user-01`, `demo-worker-02`, `demo-worker-03`) including `experiences`.
- `businesses` (`DemoBusiness[]`): 6 F&B businesses (1 owned by `demo-user-01`, 5 marketplace employers).
- `channels` (`DemoChannel[]`): 7 store recruitment channels across TP.HCM, Hà Nội, and Đà Nẵng.
- `jobs` (`DemoJob[]`): 7 open job listings across `part_time`, `shift`, and `seasonal`.
- `applications` (`DemoApplication[]`): 3 sample applications (1 submitted by worker, 2 incoming to owned business).
- `transactions` (`DemoWorkTransaction[]`): 1 completed sample transaction (`tx-demo-completed-01`).
- `feedbacks` (`DemoFeedback[]`): 1 bilateral factual feedback record (`fb-demo-01`).

Static UI lookup/formatting helpers live in [src/lib/demo/marketplace-store.ts](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/lib/demo/marketplace-store.ts), and navigation items (`NAV_ITEMS`) live in [src/components/layout/app-header.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/components/layout/app-header.tsx).

---

## 2. Local State vs. Persistent Storage

| Location | State | Storage Type | Purpose / Migration Note |
| --- | --- | --- | --- |
| [marketplace-store.ts](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/lib/demo/marketplace-store.ts) | `MarketplaceDemoState` | `localStorage` (`fnb_marketplace_demo_v1`) via `useSyncExternalStore` | Demo domain persistence; target for Supabase replacement. |
| [app-header.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/components/layout/app-header.tsx) | `mobileMenuOpen` | Ephemeral `useState` | Pure UI drawer toggle (stays client state). |
| [page.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/app/page.tsx) | `keyword`, `locationFilter`, `salaryFilter`, `jobTypeFilter` | Ephemeral `useState` | Search/filter controls; migrate to URL `searchParams` for Server Component querying. |
| [jobs/[id]/page.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/app/jobs/%5Bid%5D/page.tsx) | `feedbackBanner`, React Hook Form fields | Ephemeral `useState` / RHF | Form & submission banner (stays client state). |
| [worker/page.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/app/worker/page.tsx) | `saveMessage`, RHF fields | Ephemeral `useState` / RHF | Form & save feedback (stays client state). |
| [business/page.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/app/business/page.tsx) | `notice`, `selectedJobFilter`, `channelForm`, `jobForm` | Ephemeral `useState` / RHF | Dashboard filter & forms (stays client state). |
| [applications/page.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/app/applications/page.tsx) | `tabOverride`, `notice`, `FeedbackMiniForm` fields | Ephemeral `useState` | Role tab override & inline feedback inputs (stays client state). |
| [account/page.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/app/account/page.tsx) | `notice`, RHF fields | Ephemeral `useState` / RHF | Account edit feedback (stays client state). |

---

## 3. Data Access Layer Design

A repository boundary has been introduced so UI components remain decoupled from storage mechanics:

- **Contract**: [src/lib/data/marketplace-repository.ts](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/lib/data/marketplace-repository.ts) defines `MarketplaceRepository` and shared DTOs (`ActionResult`, `SubmitApplicationPayload`, `CreateChannelPayload`, `CreateJobPayload`, `UpdateWorkerProfilePayload`, `UpdateAccountPayload`, `SubmitFeedbackPayload`, `ApplicationDecision`).
- **Demo Implementation**: [src/lib/data/demo-marketplace-repository.ts](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/lib/data/demo-marketplace-repository.ts) implements `MarketplaceRepository` against `localStorage` and enforces the same domain rules as PostgreSQL triggers.
- **Provider Adapter**: [src/components/providers/marketplace-provider.tsx](file:///c:/Users/howte/OneDrive/Desktop/WEB/src/components/providers/marketplace-provider.tsx) delegates all mutations and state snapshots to `demoMarketplaceRepository`.
- **Future Supabase Implementation**: Add Server Component queries + Server Actions inside `src/modules/*` using `createSupabaseServerClient()`, or a `SupabaseMarketplaceRepository` calling those Server Actions, without rewriting UI presentation components.

---

## 4. Entity-to-Database Schema Mapping

| Frontend Demo Entity | Target PostgreSQL Table / View | Key Field Notes |
| --- | --- | --- |
| `DemoUserAccount` | `public.profiles` + `public.user_private_contacts` | `fullName`, `displayName` → `profiles`; `privatePhone`, `privateEmail` → `user_private_contacts` (RLS-gated). |
| `DemoWorkerProfile` | `public.worker_profiles` (+ `profiles` join) | `bio`, `isStudent`, `availabilitySummary`, `skills`, `demoVerificationStatus` (`verification_status`). |
| `DemoBusiness` | `public.public_businesses` (public) / `public.businesses` (owner) | Public pages read `public_businesses`; owner dashboard reads `businesses`. |
| `DemoChannel` | `public.channels` | Maps 1:1 except `channels.slug` must be generated on creation. |
| `DemoJob` | `public.jobs` | Maps 1:1 except `requirements: string[]` (see gaps below). |
| `DemoApplication` | `public.applications` (+ `profiles` / `worker_profiles` join) | `agreed_*` fields locked until `accepted` per `20261205000002`. |
| `DemoWorkTransaction` | `public.work_transactions` | Includes `worker_completed_confirmed_at` & `employer_completed_confirmed_at` from `20261205000002`. |
| `DemoFeedback` | `public.feedbacks` | Maps 1:1 (`work_completed_as_agreed`, `communication_clear`, `would_work_again`, `comment`). |

---

## 5. Missing Database Tables & Fields Required by the Current UI

1. **`public.worker_experiences` table (Missing)**
   - Current UI (`WorkerProfileView`) displays structured prior F&B experience (`roleTitle`, `storeName`, `period`, `summary`).
   - Current DB has no `worker_experiences` table (only `worker_profiles.bio` and in-platform `work_transactions`).
2. **`public.worker_profiles.headline` & `location_summary` / `school_or_district` (Missing columns)**
   - UI displays `headline` (job applicant cards & profile header) and `schoolOrDistrict` (worker district/campus).
3. **`public.jobs.requirements` (`text[]`) (Missing column)**
   - UI collects line-separated `requirementsText` on `/business` and renders a bulleted requirement checklist on `/jobs/[id]`.
4. **`public.businesses.short_description` & `public.public_businesses` projection (Missing column)**
   - `/jobs/[id]` displays `business.shortDescription` publicly; `businesses` currently lacks `short_description`, and `public_businesses` only exposes `id`, `brand_name`, `business_type`, `verification_status`, `verified_at`, `created_at`.
5. **Public `feedbacks` read visibility (`RLS` consideration)**
   - `20261205000001_initial_schema.sql` restricts `feedbacks` `SELECT` to `authenticated`. If anonymous visitors should view factual feedback on public worker profiles, either allow `anon` `SELECT` on a public-safe view or gate worker profiles behind sign-in.
6. **`channels.slug` auto-generation & `businesses` required legal fields**
   - `channels.slug` (`NOT NULL UNIQUE`) is not collected in `/business` UI and should be auto-generated server-side.
   - `businesses.legal_name` and `businesses.headquarters_address` (`NOT NULL`) will need an onboarding/business-setup form when replacing the pre-seeded demo business.
7. **`account.activeRole` persistence**
   - Currently stored in `localStorage`. In production, keep it as a client/cookie UI preference (since `AGENTS.md` models dual roles via existence of `worker_profiles` and `businesses` rather than an auth role column).
