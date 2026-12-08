-- dedicated 1:1 assessment table for Office & Field Experts
create table if not exists public.report_assessments (
  report_id uuid primary key references public.incident_reports(id) on delete cascade,
  assigned_expert_id uuid references public.profiles(id) on delete set null,
  reviewed_by uuid references public.profiles(id) on delete set null,
  ai_severity text default 'Moderate',
  confirmed_severity text,
  severity_confirmed boolean not null default false,
  expert_notes text,
  revisit_date date,
  endorsed_resources jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists idx_report_assessments_expert
  on public.report_assessments(assigned_expert_id);

-- enable RLS
alter table public.report_assessments enable row level security;

-- Office staff can read and manage all assessments
create policy "Office can manage all report assessments"
  on public.report_assessments
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'office'
    )
  )
  with check (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'office'
    )
  );

-- field experts can view and update assessments assigned to them
create policy "Experts can view and update assigned assessments"
  on public.report_assessments
  for all
  to authenticated
  using (
    assigned_expert_id = auth.uid()
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'expert'
    )
  )
  with check (
    assigned_expert_id = auth.uid()
  );

-- farmers can read assessment outcomes on their own reports
create policy "Farmers can view assessments on own reports"
  on public.report_assessments
  for select
  to authenticated
  using (
    exists (
      select 1 from public.incident_reports r
      where r.id = report_id and r.farmer_id = auth.uid()
    )
  );

-- staff read/update policies on existing tables
create policy "Staff can view all profiles"
  on public.profiles
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role in ('office', 'expert')
    )
  );

create policy "office can update incident report status"
  on public.incident_reports
  for all
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'office'
    )
  );

create policy "Experts can view and update assigned incident reports"
  on public.incident_reports
  for all
  to authenticated
  using (
    exists (
      select 1 from public.report_assessments ra
      where ra.report_id = id and ra.assigned_expert_id = auth.uid()
    )
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role = 'expert'
    )
  );

create policy "Staff can view all report media"
  on public.report_media
  for select
  to authenticated
  using (
    exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role in ('office', 'expert')
    )
  );

create policy "Staff can read report-media objects"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'report-media'
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.role in ('office', 'expert')
    )
  );