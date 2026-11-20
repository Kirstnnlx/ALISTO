-- private storage bucket for photos and voice notes, plus its policies.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('report-media', 'report-media', false, 6291456,
        array['image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- files are stored as  <farmer id>/<submission id>/<unique file name>
-- farmers cannot overwrite files.
drop policy if exists "report-media: farmers upload to own folder"      on storage.objects;
drop policy if exists "report-media: farmers replace own files"         on storage.objects;
drop policy if exists "report-media: farmers delete own files"          on storage.objects;
drop policy if exists "report-media: farmers delete unsubmitted files"  on storage.objects;
drop policy if exists "report-media: read own files or staff"           on storage.objects;

create policy "report-media: farmers upload to own folder" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'report-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- farmers may delete only files that are NOT attached to a report yet
-- submitted evidence cannot be removed
create policy "report-media: farmers delete unsubmitted files" on storage.objects
  for delete to authenticated using (
    bucket_id = 'report-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (select 1 from public.report_media m where m.storage_path = name));

create policy "report-media: read own files or staff" on storage.objects
  for select to authenticated using (
    bucket_id = 'report-media'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_staff()));
