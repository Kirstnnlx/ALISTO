-- submit_report(): the only way a report gets created
create or replace function public.submit_report(
  p_client_request_id uuid,
  p_crop              text,
  p_problem_type      text,
  p_symptoms          text[],
  p_description       text,
  p_latitude          float8,
  p_longitude         float8,
  p_location_source   text,
  p_barangay          text,
  p_media             jsonb
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_id     uuid;
  v_ref    text;
  v_prefix text;
  v_item   jsonb;
  v_photos int := 0;
  v_voices int := 0;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and role = 'farmer') then
    raise exception 'farmers_only';
  end if;

  -- checks whether the farmer has already submitted a report using the same request ID
  select r.id, r.reference_no into v_id, v_ref
  from public.incident_reports r
  where r.farmer_id = v_uid and r.client_request_id = p_client_request_id;
  if found then
    return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', true);
  end if;

  -- prevent similar submissions within 5 minutes
  select r.id, r.reference_no into v_id, v_ref
  from public.incident_reports r
  where r.farmer_id = v_uid
    and r.crop = btrim(p_crop)
    and r.problem_type = p_problem_type
    and r.created_at > now() - interval '5 minutes'
  order by r.created_at desc
  limit 1;
  if found then
    return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', true);
  end if;

  -- simple spam guard: at most 10 reports per farmer per 24 hours
  if (select count(*) from public.incident_reports
      where farmer_id = v_uid and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'daily_limit';
  end if;

  -- a written description (10+ characters) or a voice note is required
  if coalesce(char_length(btrim(p_description)), 0) < 10 and not exists (
       select 1 from jsonb_array_elements(coalesce(p_media, '[]'::jsonb)) as m(value)
       where m.value ->> 'kind' = 'voice') then
    raise exception 'description_or_voice_required';
  end if;

  v_prefix := v_uid::text || '/' || p_client_request_id::text || '/';

  begin
    insert into public.incident_reports
      (farmer_id, client_request_id, crop, problem_type, symptoms, description,
       latitude, longitude, location_source, barangay)
    values
      (v_uid, p_client_request_id, btrim(p_crop), p_problem_type, coalesce(p_symptoms, '{}'),
       nullif(btrim(p_description), ''), p_latitude, p_longitude, p_location_source, btrim(p_barangay))
    returning id, reference_no into v_id, v_ref;
  exception when unique_violation then
    -- two requests raced each other: return the one that won
    select r.id, r.reference_no into v_id, v_ref
    from public.incident_reports r
    where r.farmer_id = v_uid and r.client_request_id = p_client_request_id;
    return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', true);
  end;

  for v_item in select value from jsonb_array_elements(coalesce(p_media, '[]'::jsonb)) loop
    -- files must live in this farmer's own folder for this submission
    if coalesce(left(v_item ->> 'path', length(v_prefix)), '') <> v_prefix then
      raise exception 'invalid_media_path';
    end if;

    -- the file must really exist in storage (the client's list is not trusted)
    if not exists (select 1 from storage.objects o
                   where o.bucket_id = 'report-media' and o.name = v_item ->> 'path') then
      raise exception 'file_missing';
    end if;

    insert into public.report_media (report_id, kind, storage_path, mime_type, size_bytes, duration_sec)
    values (v_id, v_item ->> 'kind', v_item ->> 'path', v_item ->> 'mime_type',
            (v_item ->> 'size_bytes')::int, nullif(v_item ->> 'duration_sec', '')::int);

    if v_item ->> 'kind' = 'photo' then v_photos := v_photos + 1;
    elsif v_item ->> 'kind' = 'voice' then v_voices := v_voices + 1;
    end if;
  end loop;

  if v_photos < 1 then raise exception 'photo_required'; end if;
  if v_photos > 3 or v_voices > 1 then raise exception 'too_many_media'; end if;

  return jsonb_build_object('id', v_id, 'reference_no', v_ref, 'duplicate', false);
end;
$$;

revoke execute on function public.submit_report(uuid, text, text, text[], text, float8, float8, text, text, jsonb) from public, anon;
grant  execute on function public.submit_report(uuid, text, text, text[], text, float8, float8, text, text, jsonb) to authenticated;