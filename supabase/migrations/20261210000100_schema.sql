-- Core schema (CLAUDE.md section 7).
-- Translatable text: *_i18n JSONB shaped {"id": "...", "en": "...", "zh-CN": "..."}; `id` required.

create or replace function public.is_valid_i18n(v jsonb, required boolean default true)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when v is null then not required
    when jsonb_typeof(v) <> 'object' then false
    else
      (not required or length(trim(coalesce(v ->> 'id', ''))) > 0)
      and not exists (
        select 1 from jsonb_each(v) as e(key, value)
        where e.key not in ('id', 'en', 'zh-CN') or jsonb_typeof(e.value) <> 'string'
      )
  end
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Staff ---------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  created_at timestamptz not null default now()
);
comment on table public.profiles is 'A user with a row here is staff (single role).';

-- Lookups (editable by the developer) -------------------------------------------

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_i18n jsonb not null check (public.is_valid_i18n(name_i18n))
);

create table public.event_types (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_i18n jsonb not null check (public.is_valid_i18n(name_i18n)),
  sort_order integer not null default 0
);

create table public.scopes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name_i18n jsonb not null check (public.is_valid_i18n(name_i18n)),
  sort_order integer not null default 0
);

-- Events ------------------------------------------------------------------------

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title_i18n jsonb not null check (public.is_valid_i18n(title_i18n)),
  summary_i18n jsonb check (public.is_valid_i18n(summary_i18n, false)),
  description_i18n jsonb check (public.is_valid_i18n(description_i18n, false)),
  event_type_id uuid references public.event_types (id) on delete set null,
  city_id uuid references public.cities (id) on delete set null,
  venue_name text,
  venue_address text,
  venue_lat double precision check (venue_lat between -90 and 90),
  venue_lng double precision check (venue_lng between -180 and 180),
  map_url text check (map_url is null or map_url ~ '^https://'),
  start_date date not null,
  end_date date not null,
  is_published boolean not null default false,
  is_featured boolean not null default false,
  registration_open boolean not null default false,
  model_path text,
  cover_media_id uuid,
  client_name text,
  visitors_count integer check (visitors_count >= 0),
  exhibitors_count integer check (exhibitors_count >= 0),
  booth_count integer check (booth_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint events_dates_ordered check (end_date >= start_date),
  constraint events_coordinates_paired check ((venue_lat is null) = (venue_lng is null))
);
create index events_start_date_idx on public.events (start_date);
create trigger events_set_updated_at before update on public.events
  for each row execute function public.set_updated_at();

create table public.event_scopes (
  event_id uuid not null references public.events (id) on delete cascade,
  scope_id uuid not null references public.scopes (id) on delete cascade,
  primary key (event_id, scope_id)
);

-- Media -------------------------------------------------------------------------

create table public.media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  kind text not null check (kind in ('image', 'video')),
  original_path text not null unique,
  processed_path text,
  thumbnail_path text,
  -- Responsive image outputs: [{"width": 480, "path": "..."}, ...]. Empty for videos.
  variants jsonb not null default '[]'::jsonb check (jsonb_typeof(variants) = 'array'),
  status text not null default 'pending' check (status in ('pending', 'processing', 'ready', 'failed')),
  error text,
  attempts integer not null default 0,
  locked_at timestamptz,
  width integer,
  height integer,
  duration_seconds numeric,
  caption_i18n jsonb check (public.is_valid_i18n(caption_i18n, false)),
  sort_order integer not null default 0,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index media_event_sort_idx on public.media (event_id, sort_order);
create index media_queue_idx on public.media (created_at) where status in ('pending', 'processing');
create trigger media_set_updated_at before update on public.media
  for each row execute function public.set_updated_at();

alter table public.events
  add constraint events_cover_media_fk
  foreign key (cover_media_id) references public.media (id) on delete set null;

-- Booths and brands (maintained by the developer for now, CLAUDE.md 6.4) ---------

create table public.exhibitors (
  id uuid primary key default gen_random_uuid(),
  brand_name text not null,
  logo_path text,
  category text,
  website_url text check (website_url is null or website_url ~ '^https?://'),
  is_logo_approved boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.booths (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  code text not null check (code ~ '^[A-Z0-9-]+$'),
  label text,
  area_sqm numeric check (area_sqm > 0),
  status text not null default 'available' check (status in ('available', 'reserved', 'sold')),
  exhibitor_id uuid references public.exhibitors (id) on delete restrict,
  unique (event_id, code),
  constraint booths_sold_has_exhibitor check (status <> 'sold' or exhibitor_id is not null)
);

-- Registrations -------------------------------------------------------------------

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  intent text not null check (intent in ('visitor', 'exhibitor', 'client')),
  event_id uuid references public.events (id) on delete set null,
  booth_code text,
  exhibitor_id uuid references public.exhibitors (id) on delete set null,
  full_name text not null check (length(trim(full_name)) between 1 and 200),
  whatsapp text not null check (whatsapp ~ '^[0-9]{8,15}$'),
  email text check (email is null or length(email) <= 320),
  company text,
  city text,
  category text,
  event_type_interest text,
  approximate_date text,
  message text check (message is null or length(message) <= 4000),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'approved', 'rejected', 'closed')),
  internal_notes text,
  locale text not null check (locale in ('id', 'en', 'zh-CN')),
  consent_at timestamptz not null,
  consent_version text not null,
  created_at timestamptz not null default now()
);
create index registrations_created_idx on public.registrations (created_at desc);

-- Site settings (edited by the developer, not from the admin) -----------------------

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger site_settings_set_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

-- Public projections ----------------------------------------------------------------

-- Published events with the derived phase (dates compared in Asia/Jakarta, CLAUDE.md 6.2).
-- security_invoker: callers only see rows their own RLS allows.
create view public.events_public
with (security_invoker = true)
as
select
  e.*,
  case
    when t.today < e.start_date then 'upcoming'
    when t.today > e.end_date then 'past'
    else 'ongoing'
  end as phase
from public.events e
cross join lateral (select (now() at time zone 'Asia/Jakarta')::date as today) t
where e.is_published;

-- Booths of published events with their brand. Runs with the owner's rights on purpose:
-- it is the only public path to booths/exhibitors and it hides unapproved logos.
create view public.booths_public
with (security_barrier = true)
as
select
  b.id,
  b.event_id,
  b.code,
  b.label,
  b.area_sqm,
  b.status,
  case when b.status = 'sold' then x.brand_name end as brand_name,
  case when b.status = 'sold' and x.is_logo_approved then x.logo_path end as brand_logo_path
from public.booths b
join public.events e on e.id = b.event_id and e.is_published
left join public.exhibitors x on x.id = b.exhibitor_id;
