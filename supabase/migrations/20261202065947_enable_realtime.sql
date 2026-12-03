-- enable Realtime on incident_reports and report_assessments
alter publication supabase_realtime add table public.incident_reports;
alter publication supabase_realtime add table public.report_assessments;

alter table public.incident_reports replica identity full;
alter table public.report_assessments replica identity full;

-- shared Gemini outbreak cluster insights table for all OCVAS staff
create table if not exists public.outbreak_cluster_insights (
  cluster_key text primary key,
  threat_title text not null,
  contagion_assessment text not null,
  summary text not null,
  recommended_buffer_meters integer not null,
  at_risk_neighbor_barangays text[] not null default '{}',
  field_protocol text not null,
  incident_count integer not null default 0,
  generated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create trigger trg_outbreak_cluster_insights_updated
  before update on public.outbreak_cluster_insights
  for each row
  execute function set_updated_at();

alter table public.outbreak_cluster_insights enable row level security;

create policy "Staff can read cluster insights"
  on public.outbreak_cluster_insights
  for select
  to authenticated
  using (private.is_staff());

create policy "Staff can insert and update cluster insights"
  on public.outbreak_cluster_insights
  for all
  to authenticated
  using (private.is_staff())
  with check (private.is_staff());