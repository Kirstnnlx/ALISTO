-- 1. incident_reports: align problem_type check constraint with ui values

-- drop the old tagalog-only constraint
alter table public.incident_reports
  drop constraint if exists incident_reports_problem_type_check;

-- migrate existing rows from old tagalog values to the new ui values
-- 'peste' and 'sakit' (disease) both map to 'pest'; 'iba' maps to 'other'
update public.incident_reports
  set problem_type = case problem_type
    when 'peste' then 'pest'
    when 'sakit' then 'pest'
    when 'iba'   then 'other'
    else problem_type
  end
  where problem_type in ('peste', 'sakit', 'iba');

-- add new constraint matching the ui category values
alter table public.incident_reports
  add constraint incident_reports_problem_type_check
    check (problem_type in ('pest', 'weather', 'water', 'other'));

-- 2. incident_reports: replace single crop column with crops text array

-- add the new crops array column
alter table public.incident_reports
  add column if not exists crops text[] not null default '{}';

-- safely carry forward existing single-crop data only if the old column still exists
do $$
begin
  if exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name   = 'incident_reports'
       and column_name  = 'crop'
  ) then
    execute 'update public.incident_reports set crops = array[crop] where crop is not null and crop <> '''' and (crops is null or cardinality(crops) = 0)';
    execute 'alter table public.incident_reports drop constraint if exists incident_reports_crop_check';
    execute 'alter table public.incident_reports drop column if exists crop';
  end if;
end $$;

-- 3. incident_reports: add assistance_type column

-- nullable: not every report flow requires a specific assistance type
alter table public.incident_reports
  add column if not exists assistance_type text
    check (assistance_type in ('help', 'inspection', 'information', 'unsure'));

-- 4. incident_reports: drop unused symptoms column
-- farmers describe symptoms directly in the freeform description field

alter table public.incident_reports
  drop constraint if exists incident_reports_symptoms_check;

alter table public.incident_reports
  drop column if exists symptoms;

-- 5. report_media: strip voice support, images only

-- remove any existing voice records before tightening the constraint
delete from public.report_media where kind = 'voice';

-- drop the duration_sec column
alter table public.report_media
  drop column if exists duration_sec;

-- update kind to only allow photos
alter table public.report_media
  drop constraint if exists report_media_kind_check;

alter table public.report_media
  add constraint report_media_kind_check
    check (kind = 'photo');

-- update mime_type to only allow image formats
alter table public.report_media
  drop constraint if exists report_media_mime_type_check;

alter table public.report_media
  add constraint report_media_mime_type_check
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp'));

-- 6. storage bucket: narrow allowed mime types to images only

update storage.buckets
  set allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'report-media';

-- 7. rewrite submit_report() without symptoms and voice

create or replace function public.submit_report(
  p_client_request_id  uuid,
  p_crops              text[],
  p_problem_type       text,
  p_assistance_type    text,
  p_description        text,
  p_latitude           float8,
  p_longitude          float8,
  p_location_source    text,
  p_barangay           text,
  p_media              jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid   := auth.uid();
  v_id     uuid;
  v_ref    text;
  v_prefix text;
  v_item   jsonb;
  v_photos int    := 0;
  v_lat    float8 := p_latitude;
  v_lon    float8 := p_longitude;
begin
  -- authentication and role check
  if v_uid is null then raise exception 'not_authenticated'; end if;

  if not exists (
    select 1 from public.profiles where id = v_uid and role = 'farmer'
  ) then
    raise exception 'farmers_only';
  end if;

  -- at least one crop must be specified
  if p_crops is null or cardinality(p_crops) = 0 then
    raise exception 'crops_required';
  end if;

  -- description must be at least 10 characters
  if coalesce(char_length(btrim(p_description)), 0) < 10 then
    raise exception 'description_too_short';
  end if;

  -- when the farmer uses their registered farm location, auto-fetch coordinates
  -- from their profile so the UI does not have to send lat/lng manually
  if p_location_source = 'farm_profile' then
    select latitude, longitude
      into v_lat, v_lon
      from public.profiles
     where id = v_uid;
  end if;

  if v_lat is null or v_lon is null then
    raise exception 'coordinates_required';
  end if;

  -- idempotency: if this exact client_request_id was already submitted, return it
  select r.id, r.reference_no into v_id, v_ref
    from public.incident_reports r
   where r.farmer_id = v_uid
     and r.client_request_id = p_client_request_id;

  if found then
    return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', true);
  end if;

  -- duplicate guard: same problem type submitted within the last 5 minutes
  select r.id, r.reference_no into v_id, v_ref
    from public.incident_reports r
   where r.farmer_id    = v_uid
     and r.problem_type = p_problem_type
     and r.created_at   > now() - interval '5 minutes'
   order by r.created_at desc
   limit 1;

  if found then
    return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', true);
  end if;

  -- spam guard: max 10 reports per farmer per 24 hours
  if (
    select count(*)
      from public.incident_reports
     where farmer_id  = v_uid
       and created_at > now() - interval '24 hours'
  ) >= 10 then
    raise exception 'daily_limit';
  end if;

  -- the expected storage path prefix for files in this submission
  v_prefix := v_uid::text || '/' || p_client_request_id::text || '/';

  -- insert the report row (no symptoms column)
  begin
    insert into public.incident_reports (
      farmer_id, client_request_id, crops, problem_type, assistance_type,
      description, latitude, longitude, location_source, barangay
    )
    values (
      v_uid, p_client_request_id, p_crops, p_problem_type, p_assistance_type,
      nullif(btrim(p_description), ''),
      v_lat, v_lon, p_location_source, btrim(p_barangay)
    )
    returning id, reference_no into v_id, v_ref;

  exception when unique_violation then
    -- race condition: another concurrent request with the same id already won
    select r.id, r.reference_no into v_id, v_ref
      from public.incident_reports r
     where r.farmer_id = v_uid and r.client_request_id = p_client_request_id;

    return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', true);
  end;

  -- process optional photo attachments (images only, max 3)
  for v_item in
    select value from jsonb_array_elements(coalesce(p_media, '[]'::jsonb))
  loop
    -- each file path must be inside this farmer's own submission folder
    if coalesce(left(v_item->>'path', length(v_prefix)), '') <> v_prefix then
      raise exception 'invalid_media_path';
    end if;

    -- the file must actually exist in the storage bucket (never trust the client list)
    if not exists (
      select 1 from storage.objects o
       where o.bucket_id = 'report-media'
         and o.name      = v_item->>'path'
    ) then
      raise exception 'file_missing';
    end if;

    -- store the photo reference (no duration_sec: voice has been removed)
    insert into public.report_media (report_id, kind, storage_path, mime_type, size_bytes)
    values (
      v_id,
      'photo',
      v_item->>'path',
      v_item->>'mime_type',
      (v_item->>'size_bytes')::int
    );

    v_photos := v_photos + 1;
  end loop;

  -- enforce the 3-photo cap
  if v_photos > 3 then raise exception 'too_many_photos'; end if;

  return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', false);
end;
$$;

-- permissions
revoke execute on function public.submit_report(uuid, text[], text, text, text, float8, float8, text, text, jsonb) from public, anon;
grant  execute on function public.submit_report(uuid, text[], text, text, text, float8, float8, text, text, jsonb) to authenticated;
