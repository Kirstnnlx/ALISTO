-- drop obsolete 11-parameter submit_report overload
drop function if exists public.submit_report(
  uuid, text[], text, text, text[], text, double precision, double precision, text, text, jsonb
);

-- add is_active and specialization columns to profiles
alter table public.profiles
  add column if not exists is_active boolean not null default true,
  add column if not exists specialization text;

-- update handle_new_user trigger to support invited/admin-created staff roles (expert / office)
-- and store specialization for expert accounts while enforcing farmer default on public signups
create or replace function public.handle_new_user() returns trigger
    language plpgsql security definer
    set search_path to ''
    as $$
declare
  v_requested_role text;
  v_role text;
  v_full_name text;
  v_specialization text;
begin
  -- check app_metadata first (set by supabase admin / invite api, secure against client tampering)
  v_requested_role := nullif(btrim(new.raw_app_meta_data ->> 'role'), '');

  -- only allow user_metadata role if the user was invited or created by an administrator
  if v_requested_role is null and (
    new.invited_at is not null
    or coalesce(current_setting('request.jwt.claim.role', true), '') <> 'anon'
  ) then
    v_requested_role := nullif(btrim(new.raw_user_meta_data ->> 'role'), '');
  end if;

  if v_requested_role in ('expert', 'office') then
    v_role := v_requested_role;
  else
    v_role := 'farmer';
  end if;

  -- only save specialization when the verified role is 'expert'
  if v_role = 'expert' then
    v_specialization := coalesce(
      nullif(btrim(new.raw_app_meta_data ->> 'specialization'), ''),
      nullif(btrim(new.raw_user_meta_data ->> 'specialization'), '')
    );
  else
    v_specialization := null;
  end if;

  v_full_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'User'), '@', 1)
  );

  insert into public.profiles (
    id,
    full_name,
    mobile_number,
    latitude,
    longitude,
    role,
    specialization,
    barangay,
    onboarding_completed,
    is_active
  )
  values (
    new.id,
    v_full_name,
    nullif(new.raw_user_meta_data ->> 'mobile_number', ''),
    nullif(new.raw_user_meta_data ->> 'latitude', '')::double precision,
    nullif(new.raw_user_meta_data ->> 'longitude', '')::double precision,
    v_role,
    v_specialization,
    nullif(new.raw_user_meta_data ->> 'barangay', ''),
    (v_role in ('expert', 'office')),
    true
  );

  return new;
end;
$$;