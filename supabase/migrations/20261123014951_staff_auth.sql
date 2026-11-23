-- drop obsolete 11-parameter submit_report overload
drop function if exists public.submit_report(
  uuid, text[], text, text, text[], text, double precision, double precision, text, text, jsonb
);

-- add is_active column to profiles so staff and farmer accounts can be verified on login and deactivated cleanly
alter table public.profiles
  add column if not exists is_active boolean not null default true;

-- update handle_new_user trigger to support invited/admin-created staff roles (expert / office)
-- while strictly enforcing that public self-registered users always default to farmer
create or replace function public.handle_new_user() returns trigger
    language plpgsql security definer
    set search_path to ''
    as $$
declare
  v_requested_role text;
  v_role text;
  v_full_name text;
begin
  -- check app_metadata first (set by supabase admin / invite api, secure against client tampering)
  v_requested_role := nullif(btrim(new.raw_app_meta_data ->> 'role'), '');

  -- only allow user_metadata role if the user was invited or created by an administrator
  -- (public self-registration with anon key cannot spoof office/expert role)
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
    nullif(new.raw_user_meta_data ->> 'barangay', ''),
    (v_role in ('expert', 'office')),
    true
  );

  return new;
end;
$$;
