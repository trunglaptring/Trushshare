# Project: F&B Workforce Marketplace

## 1. Project Objective

Build a two-sided F&B recruitment marketplace connecting
businesses with part-time workers.

The platform provides verified information, transaction
history and bilateral feedback.

The platform DOES NOT create user rankings or trust scores.

## 2. Technology Stack

- Next.js App Router
- TypeScript strict mode
- Tailwind CSS
- Supabase PostgreSQL
- Supabase Auth
- Supabase Storage
- Zod
- React Hook Form
- Vitest
- Playwright

## 3. Architecture Rules

- Use modular monolith architecture.
- Organize business logic by domain.
- Keep database operations outside UI components.
- Use Server Components by default.
- Use Client Components only when interaction requires them.
- Validate all external inputs with Zod.
- Generate database types from Supabase.
- Use migrations for all database changes.

## 4. Security Rules

- Enable RLS on all user-related tables.
- Never expose Supabase Service Role Key.
- Never trust user IDs or roles sent by clients.
- Verify authorization on the server and database.
- Never expose private contact information by default.
- Keep dispute evidence private.
- Record administrative actions.
- Never allow users to assign themselves admin privileges.

## 5. Business Rules

- A user can be both a worker and a business owner.
- A business can manage multiple channels.
- A channel can publish multiple jobs.
- Applications must belong to an existing job.
- Transactions must originate from accepted applications.
- Feedback must belong to a valid transaction.
- Each participant can submit at most one feedback per transaction.
- No public ranking or trust score.
- Disputes must not be treated as proven allegations.
- Preserve the original agreed employment terms.

## 6. Coding Rules

- Use strict TypeScript.
- Avoid unnecessary dependencies.
- Avoid duplicated business logic.
- Keep components small and reusable.
- Use clear and consistent naming.
- Do not use `any` unless absolutely necessary.
- Do not suppress TypeScript errors without justification.
- Do not use mock data in production features.

## 7. Development Workflow

Before implementing a feature:

1. Read the relevant module.
2. Understand existing database schema.
3. Identify affected modules.
4. Write an implementation plan.
5. Implement the feature.
6. Run lint and type checks.
7. Run relevant tests.
8. Report changed files and remaining issues.

## 8. Change Management

- Never modify database schema without a migration.
- Never delete existing data to fix a migration.
- Never rewrite unrelated modules.
- Never change the agreed architecture without approval.
- Never silently weaken security policies.
- Explain breaking changes before applying them.

## 9. Definition of Done

A feature is complete only when:

- Its business logic works.
- Authorization is tested.
- Input validation works.
- Error states are handled.
- TypeScript checks pass.
- Relevant tests pass.
- Documentation is updated.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
