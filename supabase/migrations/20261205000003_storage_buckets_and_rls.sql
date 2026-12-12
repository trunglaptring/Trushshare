-- =============================================================================
-- Migration: 20261205000003_storage_buckets_and_rls.sql
-- Purpose: Provision private Supabase Storage buckets and real RLS policies
--          verifying dispute_id, request_id, and participant ownership.
-- NOTE: Requires Supabase `storage` schema (Supabase CLI / Supabase Cloud).
-- =============================================================================

-- 1. Provision strictly private buckets (idempotent)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'dispute-evidence',
    'dispute-evidence',
    false,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  ),
  (
    'verification-documents',
    'verification-documents',
    false,
    10485760,
    array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
  )
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Storage RLS policies on storage.objects
--    Path convention for dispute-evidence:
--      <dispute_id>/<uploader_user_id>/<filename>
--    Path convention for verification-documents:
--      <user_id>/<request_id>/<filename>

drop policy if exists "Dispute participants can upload own dispute evidence" on storage.objects;
create policy "Dispute participants can upload own dispute evidence"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'dispute-evidence'
    and public.can_upload_dispute_evidence(name, auth.uid())
  );

drop policy if exists "Uploader or admin can read dispute evidence" on storage.objects;
create policy "Uploader or admin can read dispute evidence"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'dispute-evidence'
    and public.can_read_dispute_evidence(name, auth.uid())
  );

drop policy if exists "Only admins can delete dispute evidence objects" on storage.objects;
create policy "Only admins can delete dispute evidence objects"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'dispute-evidence'
    and public.is_admin()
  );

drop policy if exists "Owners can upload pending verification documents" on storage.objects;
create policy "Owners can upload pending verification documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'verification-documents'
    and public.can_upload_verification_document(name, auth.uid())
  );

drop policy if exists "Owner or admin can read verification documents" on storage.objects;
create policy "Owner or admin can read verification documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and public.can_read_verification_document(name, auth.uid())
  );

drop policy if exists "Only admins can delete verification documents" on storage.objects;
create policy "Only admins can delete verification documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'verification-documents'
    and public.is_admin()
  );
