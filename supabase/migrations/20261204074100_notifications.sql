-- create notifications table
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null check (
    category in (
      'report_status',
      'expert_assigned',
      'revisit',
      'resource',
      'bulletin'
    )
  ),
  title text not null,
  body text not null,
  barangay text,
  report_id uuid references public.incident_reports(id) on delete set null,
  bulletin_id uuid references public.ocvas_bulletins(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_created
  on public.notifications (user_id, created_at desc);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, read_at)
  where read_at is null;

-- RLS (farmers read & mark their own notifications as read)
alter table public.notifications enable row level security;

drop policy if exists "Notifications: read own" on public.notifications;
create policy "Notifications: read own"
  on public.notifications
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Notifications: update own" on public.notifications;
create policy "Notifications: update own"
  on public.notifications
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.mark_all_notifications_read()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_updated integer;
begin
  update public.notifications
  set read_at = now()
  where user_id = auth.uid()
    and read_at is null;

  get diagnostics v_updated = row_count;
  return v_updated;
end;
$$;

grant execute on function public.mark_all_notifications_read() to authenticated;

-- trigger function: incident_reports status updates
create or replace function public.notify_farmer_on_report_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status_label text;
  v_body text;
begin
  if NEW.status is distinct from OLD.status then
    v_status_label := case lower(coalesce(NEW.status, ''))
      when 'pending' then 'Pending'
      when 'in_review' then 'In Review'
      when 'under_review' then 'Under Review'
      when 'assigned' then 'May Nakatalagang Expert'
      when 'assessed' then 'Na-assess Na'
      when 'resolved' then 'Resolved'
      when 'closed' then 'Closed'
      else initcap(replace(coalesce(NEW.status, 'updated'), '_', ' '))
    end;

    v_body := format(
      'Ang report mo (%s) para sa %s ay %s na.',
      coalesce(NEW.reference_no, 'Walang Ref #'),
      coalesce(NEW.problem_type, 'iyong sakahan'),
      v_status_label
    );

    insert into public.notifications (
      user_id,
      category,
      title,
      body,
      barangay,
      report_id,
      metadata
    )
    values (
      NEW.farmer_id,
      'report_status',
      'Update sa Report Status',
      v_body,
      NEW.barangay,
      NEW.id,
      jsonb_build_object(
        'reference_no', NEW.reference_no,
        'old_status', OLD.status,
        'new_status', NEW.status,
        'problem_type', NEW.problem_type,
        'crops', NEW.crops
      )
    );
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_notify_farmer_on_report_update on public.incident_reports;
create trigger trg_notify_farmer_on_report_update
  after update on public.incident_reports
  for each row
  execute function public.notify_farmer_on_report_update();

-- trigger function: report_assessments changes (expert, revisit, resource)
create or replace function public.notify_farmer_on_assessment_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_report record;
  v_expert_name text;
  v_resource_label text;
begin
  select id, farmer_id, reference_no, barangay, problem_type
    into v_report
  from public.incident_reports
  where id = NEW.report_id;

  if v_report.farmer_id is null then
    return NEW;
  end if;

  -- expert assigned or changed
  if (TG_OP = 'INSERT' and NEW.assigned_expert_id is not null)
     or (TG_OP = 'UPDATE' and NEW.assigned_expert_id is distinct from OLD.assigned_expert_id and NEW.assigned_expert_id is not null) then
    select full_name into v_expert_name
    from public.profiles
    where id = NEW.assigned_expert_id;

    insert into public.notifications (
      user_id,
      category,
      title,
      body,
      barangay,
      report_id,
      metadata
    )
    values (
      v_report.farmer_id,
      'expert_assigned',
      'May Nakatalagang Expert',
      format(
        '%s ang naka-assign para i-assess ang report mo (%s).',
        coalesce(v_expert_name, 'Isang agricultural expert'),
        coalesce(v_report.reference_no, 'Report')
      ),
      v_report.barangay,
      v_report.id,
      jsonb_build_object(
        'reference_no', v_report.reference_no,
        'assigned_expert_id', NEW.assigned_expert_id,
        'expert_name', v_expert_name
      )
    );
  end if;

  -- revisit date scheduled or updated
  if (TG_OP = 'INSERT' and NEW.revisit_date is not null)
     or (TG_OP = 'UPDATE' and NEW.revisit_date is distinct from OLD.revisit_date and NEW.revisit_date is not null) then
    insert into public.notifications (
      user_id,
      category,
      title,
      body,
      barangay,
      report_id,
      metadata
    )
    values (
      v_report.farmer_id,
      'revisit',
      'Naka-schedule ang Revisit',
      format(
        'May naka-set na revisit sa %s para sa report %s.',
        to_char(NEW.revisit_date, 'Mon DD, YYYY'),
        coalesce(v_report.reference_no, 'mo')
      ),
      v_report.barangay,
      v_report.id,
      jsonb_build_object(
        'reference_no', v_report.reference_no,
        'revisit_date', NEW.revisit_date,
        'expert_notes', NEW.expert_notes
      )
    );
  end if;

  -- resource endorsed / approved / release date updated
  if NEW.resource_endorsed is true and (
    TG_OP = 'INSERT'
    or OLD.resource_endorsed is distinct from true
    or NEW.approved_resource is distinct from OLD.approved_resource
    or NEW.fulfillment_method is distinct from OLD.fulfillment_method
    or NEW.release_date is distinct from OLD.release_date
  ) then
    v_resource_label := coalesce(nullif(trim(NEW.approved_resource), ''), 'assistance / resource');

    insert into public.notifications (
      user_id,
      category,
      title,
      body,
      barangay,
      report_id,
      metadata
    )
    values (
      v_report.farmer_id,
      'resource',
      'Update sa Resource / Assistance',
      case
        when NEW.release_date is not null then format(
          'Approved ang %s para sa report %s. Release date: %s.',
          v_resource_label,
          coalesce(v_report.reference_no, 'mo'),
          to_char(NEW.release_date, 'Mon DD, YYYY')
        )
        else format(
          'Na-endorse / na-approve ang %s para sa report mo (%s).',
          v_resource_label,
          coalesce(v_report.reference_no, 'Report')
        )
      end,
      v_report.barangay,
      v_report.id,
      jsonb_build_object(
        'reference_no', v_report.reference_no,
        'approved_resource', NEW.approved_resource,
        'fulfillment_method', NEW.fulfillment_method,
        'release_date', NEW.release_date,
        'endorsed_resources', NEW.endorsed_resources
      )
    );
  end if;

  return NEW;
end;
$$;

drop trigger if exists trg_notify_farmer_on_assessment_change on public.report_assessments;
create trigger trg_notify_farmer_on_assessment_change
  after insert or update on public.report_assessments
  for each row
  execute function public.notify_farmer_on_assessment_change();

-- trigger function: ocvas_bulletins active & non-expired -> notify matching active farmers
create or replace function public.notify_farmers_on_bulletin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_should_notify boolean;
  v_has_targets boolean;
begin
  v_should_notify :=
    NEW.status = 'active'
    and (NEW.expires_at is null or NEW.expires_at > now())
    and (
      TG_OP = 'INSERT'
      or OLD.status is distinct from 'active'
      or NEW.title is distinct from OLD.title
      or NEW.content is distinct from OLD.content
      or NEW.bulletin_type is distinct from OLD.bulletin_type
      or NEW.target_barangays is distinct from OLD.target_barangays
    );

  if not v_should_notify then
    return NEW;
  end if;

  v_has_targets := cardinality(coalesce(NEW.target_barangays, '{}'::text[])) > 0;

  insert into public.notifications (
    user_id,
    category,
    title,
    body,
    barangay,
    bulletin_id,
    metadata
  )
  select
    p.id,
    'bulletin',
    NEW.title,
    left(NEW.content, 220),
    p.barangay,
    NEW.id,
    jsonb_build_object(
      'reference_code', NEW.reference_code,
      'bulletin_type', NEW.bulletin_type,
      'target_barangays', NEW.target_barangays,
      'issued_by_name', NEW.issued_by_name,
      'expires_at', NEW.expires_at
    )
  from public.profiles p
  where p.role = 'farmer'
    and p.is_active = true
    and (
      not v_has_targets
      or p.barangay = any(NEW.target_barangays)
    );

  return NEW;
end;
$$;

drop trigger if exists trg_notify_farmers_on_bulletin on public.ocvas_bulletins;
create trigger trg_notify_farmers_on_bulletin
  after insert or update on public.ocvas_bulletins
  for each row
  execute function public.notify_farmers_on_bulletin();

-- enable Supabase Realtime for notifications
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;
