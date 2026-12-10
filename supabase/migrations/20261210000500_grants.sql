-- Explicit table privileges for the Data API roles.
-- The cloud project was created with "Grant API access to new tables automatically" off,
-- so nothing is granted by default. RLS (..._200_rls.sql) still decides which rows each
-- role sees; these grants only decide which tables a role may touch at all.

-- The server (registrations insert, admin helpers) and the media worker use the service role.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

-- Anonymous visitors: read-only, filtered by RLS.
grant select on public.cities, public.event_types, public.scopes, public.events,
  public.event_scopes, public.media, public.site_settings
  to anon;

-- Staff (authenticated): read lookups, manage events and media. RLS requires is_staff().
grant select on public.cities, public.event_types, public.scopes, public.site_settings,
  public.profiles, public.booths, public.exhibitors
  to authenticated;
grant select, insert, update, delete on public.events, public.event_scopes, public.media
  to authenticated;

-- registrations: no grants to anon or authenticated (server inserts with the service role).
