-- Row Level Security (CLAUDE.md section 7).

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()));
$$;
revoke all on function public.is_staff() from public;
grant execute on function public.is_staff() to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.cities enable row level security;
alter table public.event_types enable row level security;
alter table public.scopes enable row level security;
alter table public.events enable row level security;
alter table public.event_scopes enable row level security;
alter table public.media enable row level security;
alter table public.exhibitors enable row level security;
alter table public.booths enable row level security;
alter table public.registrations enable row level security;
alter table public.site_settings enable row level security;

-- Profiles: staff can read the staff list. No client writes.
create policy "staff read profiles" on public.profiles
  for select to authenticated using ((select public.is_staff()));

-- Lookups: readable by everyone. Writes only via the dashboard / service role.
create policy "public read cities" on public.cities for select to anon, authenticated using (true);
create policy "public read event types" on public.event_types for select to anon, authenticated using (true);
create policy "public read scopes" on public.scopes for select to anon, authenticated using (true);

-- Events
create policy "public read published events" on public.events
  for select to anon, authenticated using (is_published);
create policy "staff read events" on public.events
  for select to authenticated using ((select public.is_staff()));
create policy "staff insert events" on public.events
  for insert to authenticated with check ((select public.is_staff()));
create policy "staff update events" on public.events
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete events" on public.events
  for delete to authenticated using ((select public.is_staff()));

-- Event scopes
create policy "public read scopes of published events" on public.event_scopes
  for select to anon, authenticated
  using (exists (select 1 from public.events e where e.id = event_id and e.is_published));
create policy "staff manage event scopes" on public.event_scopes
  for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));

-- Media: only ready items of published events are public.
create policy "public read ready media" on public.media
  for select to anon, authenticated
  using (
    status = 'ready'
    and exists (select 1 from public.events e where e.id = event_id and e.is_published)
  );
create policy "staff read media" on public.media
  for select to authenticated using ((select public.is_staff()));
create policy "staff insert media" on public.media
  for insert to authenticated with check ((select public.is_staff()));
create policy "staff update media" on public.media
  for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "staff delete media" on public.media
  for delete to authenticated using ((select public.is_staff()));

-- Booths and exhibitors: no direct public access (see booths_public view). Staff read only.
create policy "staff read booths" on public.booths
  for select to authenticated using ((select public.is_staff()));
create policy "staff read exhibitors" on public.exhibitors
  for select to authenticated using ((select public.is_staff()));

-- Registrations: no anonymous or authenticated access at all. The server inserts with the
-- service role after Zod + Turnstile. Revoke grants too, as defense in depth.
revoke all on public.registrations from anon, authenticated;

-- Site settings: only public keys are readable.
create policy "public read public settings" on public.site_settings
  for select to anon, authenticated using (is_public);

-- Views
grant select on public.events_public to anon, authenticated;
revoke all on public.booths_public from anon, authenticated;
grant select on public.booths_public to anon, authenticated;
