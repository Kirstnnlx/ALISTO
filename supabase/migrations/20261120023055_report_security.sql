-- row level security, policies and table permissions

alter table public.incident_reports enable row level security;
alter table public.report_media     enable row level security;

drop policy if exists "Farmers read own reports"      on public.incident_reports;
drop policy if exists "Staff read all reports"        on public.incident_reports;
drop policy if exists "Farmers read own report media" on public.report_media;
drop policy if exists "Staff read all report media"   on public.report_media;

-- farmers read their own, staff (expert / office) read all
create policy "Farmers read own reports" on public.incident_reports
  for select to authenticated using (farmer_id = (select auth.uid()));
create policy "Staff read all reports" on public.incident_reports
  for select to authenticated using (public.is_staff());

create policy "Farmers read own report media" on public.report_media
  for select to authenticated using (
    exists (select 1 from public.incident_reports r
            where r.id = report_id and r.farmer_id = (select auth.uid())));
create policy "Staff read all report media" on public.report_media
  for select to authenticated using (public.is_staff());

-- reports are created ONLY through submit_report()
revoke all on public.incident_reports from anon, authenticated;
revoke all on public.report_media     from anon, authenticated;
grant select on public.incident_reports to authenticated;
grant select on public.report_media     to authenticated;
