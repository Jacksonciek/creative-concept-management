-- Storage buckets and policies (CLAUDE.md section 7).
-- Size limits are initial values: video storage/delivery is still undecided (CLAUDE.md 9.14).

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('originals', 'originals', false, 524288000, array[
    'image/jpeg', 'image/png', 'image/webp',
    'video/mp4', 'video/quicktime', 'video/webm'
  ]),
  ('media', 'media', true, 524288000, array['image/webp', 'image/jpeg', 'video/mp4']),
  ('models', 'models', true, 52428800, array['model/gltf-binary', 'application/octet-stream', 'image/webp', 'image/jpeg', 'image/png', 'video/mp4']),
  ('brand-assets', 'brand-assets', true, 5242880, array['image/png', 'image/svg+xml', 'image/webp', 'image/jpeg'])
on conflict (id) do nothing;

-- originals: private, staff only (upload, read, delete).
create policy "staff read originals" on storage.objects
  for select to authenticated using (bucket_id = 'originals' and (select public.is_staff()));
create policy "staff upload originals" on storage.objects
  for insert to authenticated with check (bucket_id = 'originals' and (select public.is_staff()));
create policy "staff update originals" on storage.objects
  for update to authenticated using (bucket_id = 'originals' and (select public.is_staff()));
create policy "staff delete originals" on storage.objects
  for delete to authenticated using (bucket_id = 'originals' and (select public.is_staff()));

-- media / models: public read happens through the public URL. The worker writes with the
-- service role. Staff may delete processed files and manage models.
-- remove() needs SELECT as well as DELETE on the objects.
create policy "staff read processed media" on storage.objects
  for select to authenticated using (bucket_id = 'media' and (select public.is_staff()));
create policy "staff delete processed media" on storage.objects
  for delete to authenticated using (bucket_id = 'media' and (select public.is_staff()));
create policy "staff manage models" on storage.objects
  for all to authenticated
  using (bucket_id = 'models' and (select public.is_staff()))
  with check (bucket_id = 'models' and (select public.is_staff()));
