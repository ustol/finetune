-- Run this in the Supabase SQL editor once.
-- The bucket remains private. Only the Edge Function service role reads/writes files.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'fine-tune-images',
  'fine-tune-images',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- No storage.objects policies are intentionally created. Browser clients cannot
-- access the private bucket directly; the Edge Function uses the service role.

-- Recommended: in the Supabase dashboard, add a Storage lifecycle rule for
-- bucket `fine-tune-images` to delete objects older than 1 day.
