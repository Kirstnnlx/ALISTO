-- 1) roles on profiles --------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('farmer', 'expert', 'office'));

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    if (select auth.uid()) is not null and (select auth.uid()) = new.id then
      new.role := 'farmer';
    end if;
  elsif new.role is distinct from old.role
        and (select auth.uid()) is not null
        and (select auth.uid()) = old.id then
    raise exception 'role_change_not_allowed';
  end if;
  return new;
end $$;

drop trigger if exists trg_profiles_protect_role on public.profiles;
create trigger trg_profiles_protect_role
  before insert or update on public.profiles
  for each row execute function public.protect_profile_role();

-- 2) helpers used by later files -----------------------------------------
-- is the signed-in user an expert or office staff?
create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('office', 'expert')
  )
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- 3) reports --------------------------------------------------------------
create sequence if not exists public.report_ref_seq start 1000;

create table if not exists public.incident_reports (
  id                uuid primary key default gen_random_uuid(),
  -- human-friendly ID shown to farmers, e.g. ALS-2026-001042
  reference_no      text not null unique default (
    'ALS-' || to_char(now() at time zone 'Asia/Manila', 'YYYY') || '-' ||
    lpad(nextval('public.report_ref_seq')::text, 6, '0')
  ),
  farmer_id         uuid not null references public.profiles(id) on delete cascade,
  client_request_id uuid not null,
  crop              text not null check (char_length(crop) between 1 and 40),
  problem_type      text not null check (problem_type in ('peste', 'sakit', 'iba')),
  symptoms          text[] not null default '{}' check (cardinality(symptoms) <= 10),
  description       text check (description is null or char_length(description) <= 1000),
  latitude          float8 not null check (latitude  between 4   and 22),
  longitude         float8 not null check (longitude between 116 and 127),
  location_source   text not null check (location_source in ('gps', 'farm_profile', 'selected')),
  barangay          text not null,
  status            text not null default 'pending'
    check (status in ('pending', 'under_review', 'needs_info', 'verified', 'rejected', 'resolved')),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (farmer_id, client_request_id)
);

create index if not exists incident_reports_farmer_idx   on public.incident_reports (farmer_id, created_at desc);
create index if not exists incident_reports_status_idx   on public.incident_reports (status, created_at desc);
create index if not exists incident_reports_barangay_idx on public.incident_reports (barangay);

drop trigger if exists trg_incident_reports_updated on public.incident_reports;
create trigger trg_incident_reports_updated before update on public.incident_reports
  for each row execute function public.set_updated_at();

-- 4) photos and the voice note ----------------------------------------------
create table if not exists public.report_media (
  id           uuid primary key default gen_random_uuid(),
  report_id    uuid not null references public.incident_reports(id) on delete cascade,
  kind         text not null check (kind in ('photo', 'voice')),
  storage_path text not null unique,
  mime_type    text not null check (mime_type in
    ('image/jpeg', 'image/png', 'image/webp', 'audio/webm', 'audio/mp4', 'audio/ogg', 'audio/mpeg')),
  size_bytes   integer not null check (size_bytes > 0 and size_bytes <= 6291456),
  duration_sec integer check (duration_sec is null or duration_sec between 1 and 120),
  created_at   timestamptz not null default now()
);
create index if not exists report_media_report_idx on public.report_media (report_id);