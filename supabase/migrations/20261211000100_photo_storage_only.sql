-- Supabase now only stores event photos and videos (owner decision, 2026-12-11).
-- Events, booths and site content live in code (src/content). There is no admin, no login
-- and no registrations table: booth registrations are emailed to the EO (Resend).
--
-- Layout: one public bucket `event-media`, one folder per event slug, for example
--   event-media/centre-point-education-expo-2024/001.jpg
-- Upload files that are already watermarked: the site shows them as they are.
--
-- This migration also removes the objects of the earlier schema when they exist, so it can
-- run on the existing cloud project as well as on a fresh one. It does not delete the old
-- buckets (originals, media, models, brand-assets): Supabase blocks deleting storage rows
-- from SQL. Empty and delete those in the dashboard (Storage) when you no longer need them.

-- 1. Old schema ------------------------------------------------------------------------
drop view if exists public.booths_public cascade;
drop view if exists public.events_public cascade;
drop function if exists public.claim_next_media() cascade;
drop table if exists public.registrations cascade;
drop table if exists public.booths cascade;
drop table if exists public.exhibitors cascade;
drop table if exists public.event_scopes cascade;
drop table if exists public.scopes cascade;
drop table if exists public.media cascade;
drop table if exists public.events cascade;
drop table if exists public.event_types cascade;
drop table if exists public.cities cascade;
drop table if exists public.site_settings cascade;
drop table if exists public.profiles cascade;
drop function if exists public.is_staff() cascade;
drop function if exists public.set_updated_at() cascade;

-- 2. Photo bucket ----------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'event-media',
  'event-media',
  true,
  52428800, -- 50 MB per file
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'video/mp4', 'video/webm']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- A public bucket serves files by URL without a policy, but listing a folder (which the site
-- does to build each event's gallery) needs SELECT on storage.objects.
drop policy if exists "event-media public read" on storage.objects;
create policy "event-media public read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'event-media');

-- No insert/update/delete policies: uploads happen in the Supabase dashboard (owner account),
-- which is not subject to these policies.
