import { useMemo, useState } from "react";
import {
  Printer,
  CalendarClock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import {
  getCaseChecklistProgress,
  type ExpertAssignedCase,
} from "../../../lib/services/expert";

interface FieldScheduleViewProps {
  cases: ExpertAssignedCase[];
  expertName?: string;
  onSelectCase?: (report: ExpertAssignedCase) => void;
}

type VisitKind = "initial" | "revisit";

interface ScheduledVisitItem {
  id: string;
  report: ExpertAssignedCase;
  visitKind: VisitKind;
  dateIso: string;
  timeLabel: string;
  isCompleted: boolean;
  isOverdue: boolean;
  completedSteps: number;
  totalSteps: number;
  statusLabel: string;
  statusTone: "blue" | "amber" | "purple" | "green" | "danger";
}

interface DayGroup {
  dateIso: string;
  headerLabel: string;
  hasOverdue: boolean;
  items: ScheduledVisitItem[];
}

function toManilaDateIso(raw?: string | null): string | null {
  if (!raw) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function formatManilaTime(raw?: string | null, fallback = "9:00 AM"): string {
  if (!raw || /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return fallback;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return fallback;
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

function getTodayManilaIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function formatDayGroupHeading(dateIso: string, todayIso: string): string {
  const [y, m, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const baseLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(dt);

  const tomorrowIso = addDaysIso(todayIso, 1);
  if (dateIso === todayIso) return `${baseLabel} — Today`;
  if (dateIso === tomorrowIso) return `${baseLabel} — Tomorrow`;
  if (dateIso < todayIso) return `${baseLabel} — Overdue`;
  return baseLabel;
}

function formatCoords(lat?: number | null, lng?: number | null): string {
  if (typeof lat !== "number" || typeof lng !== "number") {
    return "GPS pending";
  }
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

function getStatusBadgeMeta(
  status: string,
  visitKind: VisitKind,
  isOverdue: boolean
): { label: string; tone: ScheduledVisitItem["statusTone"] } {
  const s = status.toLowerCase();
  if (s === "resolved") {
    return { label: "Resources Dispatched", tone: "green" };
  }
  if (s === "verified") {
    return {
      label:
        visitKind === "revisit" ? "Revisit Scheduled" : "Verified & Endorsed",
      tone: visitKind === "revisit" ? "amber" : "purple",
    };
  }
  if (isOverdue) {
    return {
      label: visitKind === "revisit" ? "Overdue Revisit" : "Overdue Visit",
      tone: "danger",
    };
  }
  if (visitKind === "revisit") {
    return { label: "10-Day Revisit", tone: "amber" };
  }
  return { label: "For Field Verification", tone: "blue" };
}

export default function FieldScheduleView({
  cases,
  expertName = "Assigned Field Specialist",
  onSelectCase,
}: FieldScheduleViewProps) {
  const [filterKind, setFilterKind] = useState<"all" | "initial" | "revisit">(
    "all"
  );
  const todayIso = useMemo(() => getTodayManilaIso(), []);

  const { activeDayGroups, completedVisits, revisitCount, overdueCount } =
    useMemo(() => {
      const allItems: ScheduledVisitItem[] = [];

      for (const report of cases) {
        const progress = getCaseChecklistProgress(report);
        const statusLower = report.status.toLowerCase();
        const isResolved = statusLower === "resolved";
        const isVerifiedOrResolved =
          statusLower === "verified" || statusLower === "resolved";

        // 1. Primary / Initial Field Visit entry
        const initialDateIso = toManilaDateIso(report.created_at) ?? todayIso;
        const initialTime = formatManilaTime(report.created_at, "9:00 AM");
        const initialOverdue =
          !isVerifiedOrResolved && initialDateIso < todayIso;
        const initialBadge = getStatusBadgeMeta(
          report.status,
          "initial",
          initialOverdue
        );

        allItems.push({
          id: `${report.id}-initial`,
          report,
          visitKind: "initial",
          dateIso: initialDateIso,
          timeLabel: initialTime,
          isCompleted: isVerifiedOrResolved,
          isOverdue: initialOverdue,
          completedSteps: progress.completedCount,
          totalSteps: progress.totalCount,
          statusLabel: initialBadge.label,
          statusTone: initialBadge.tone,
        });

        // 2. 10-Day Follow-Up Revisit entry (if scheduled)
        if (report.revisit_date) {
          const revisitIso = toManilaDateIso(report.revisit_date);
          if (revisitIso) {
            const revisitOverdue = !isResolved && revisitIso < todayIso;
            const revisitBadge = getStatusBadgeMeta(
              isResolved ? "resolved" : "under_review",
              "revisit",
              revisitOverdue
            );

            allItems.push({
              id: `${report.id}-revisit`,
              report,
              visitKind: "revisit",
              dateIso: revisitIso,
              timeLabel: "9:00 AM",
              isCompleted: isResolved,
              isOverdue: revisitOverdue,
              completedSteps: progress.completedCount,
              totalSteps: progress.totalCount,
              statusLabel: isResolved
                ? "Revisit Completed"
                : revisitBadge.label,
              statusTone: isResolved ? "green" : revisitBadge.tone,
            });
          }
        }
      }

      const filtered = allItems.filter((item) =>
        filterKind === "all" ? true : item.visitKind === filterKind
      );

      const active = filtered.filter((i) => !i.isCompleted);
      const completed = filtered
        .filter((i) => i.isCompleted)
        .sort((a, b) => b.dateIso.localeCompare(a.dateIso));

      const groupMap = new Map<string, ScheduledVisitItem[]>();
      for (const item of active) {
        const list = groupMap.get(item.dateIso) ?? [];
        list.push(item);
        groupMap.set(item.dateIso, list);
      }

      const sortedGroups: DayGroup[] = Array.from(groupMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([dateIso, items]) => ({
          dateIso,
          headerLabel: formatDayGroupHeading(dateIso, todayIso),
          hasOverdue: items.some((i) => i.isOverdue),
          items,
        }));

      return {
        activeDayGroups: sortedGroups,
        completedVisits: completed,
        revisitCount: allItems.filter(
          (i) => i.visitKind === "revisit" && !i.isCompleted
        ).length,
        overdueCount: active.filter((i) => i.isOverdue).length,
      };
    }, [cases, filterKind, todayIso]);

  const badgeStyles: Record<ScheduledVisitItem["statusTone"], string> = {
    blue: "border-sky-300 bg-sky-50 text-sky-700",
    amber: "border-amber-300 bg-amber-50 text-amber-800",
    purple: "border-purple-300 bg-purple-50 text-purple-700",
    green: "border-emerald-300 bg-emerald-50 text-emerald-700",
    danger: "border-rose-300 bg-rose-50 text-rose-700",
  };

  const totalActiveCount = activeDayGroups.reduce(
    (acc, g) => acc + g.items.length,
    0
  );

  const generatedTimestamp = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* =========================================================
          DEDICATED PRINTABLE OCVAS FIELD ROUTE SHEET (MATCHES VOUCHER)
         ========================================================= */}
      <div className="hidden bg-white px-2 py-1 text-neutral-900 print:block">
        <style>{`
          @media print {
            @page {
              size: A4 portrait;
              margin: 14mm;
            }
          }
        `}</style>

        {/* Official Letterhead — Matches OCVAS Voucher */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-neutral-900 pb-3.5">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-neutral-500">
              REPUBLIC OF THE PHILIPPINES &bull; CITY GOVERNMENT OF BATANGAS
            </p>
            <h1 className="mt-0.5 text-[16px] font-extrabold tracking-tight text-neutral-950">
              Office of the City Veterinary and Agricultural Services (OCVAS)
            </h1>
            <p className="mt-0.5 text-[11px] font-medium text-neutral-600">
              ALIS&apos;TO Official Field Verification &amp; 10-Day Revisit Route
              Sheet
            </p>
          </div>

          <div className="shrink-0 text-right">
            <div className="font-mono text-[12px] font-extrabold text-neutral-950">
              {totalActiveCount} ACTIVE{" "}
              {totalActiveCount === 1 ? "STOP" : "STOPS"}
            </div>
            <div className="mt-0.5 text-[10px] text-neutral-500">
              Generated: {generatedTimestamp}
            </div>
            <div className="mt-0.5 text-[10px] font-semibold text-neutral-700">
              10-Day Revisits: {revisitCount} &bull; Overdue: {overdueCount}
            </div>
          </div>
        </div>

        {/* Route Cards — Rounded Voucher Card Aesthetic */}
        {activeDayGroups.length === 0 ? (
          <div className="mt-5 rounded-xl border border-neutral-300 p-6 text-center text-xs text-neutral-600">
            No scheduled field visits or 10-day revisits for this route sheet.
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            {activeDayGroups.map((group) => (
              <div
                key={group.dateIso}
                className="break-inside-avoid rounded-xl border border-neutral-300 px-4 py-3.5"
              >
                <div className="flex items-center justify-between border-b border-neutral-200 pb-2">
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-neutral-500">
                    SCHEDULED VISIT DATE &mdash;{" "}
                    <strong className="text-neutral-900">
                      {group.headerLabel}
                    </strong>
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-600">
                    {group.items.length}{" "}
                    {group.items.length === 1 ? "Farm Stop" : "Farm Stops"}
                  </span>
                </div>

                <div className="divide-y divide-neutral-200">
                  {group.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-12 gap-3 py-3 first:pt-2.5 last:pb-0.5 text-[11px]"
                    >
                      {/* Left Column: Ref, Time & Visit Type */}
                      <div className="col-span-4 space-y-1.5">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                            Stop #{idx + 1} &bull; Reference Code
                          </div>
                          <div className="font-mono text-[11.5px] font-extrabold text-neutral-950">
                            {item.report.reference_code}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                            Time &amp; Visit Type
                          </div>
                          <div className="font-semibold text-neutral-800">
                            {item.timeLabel} &bull;{" "}
                            <span className="text-emerald-800">
                              {item.visitKind === "revisit"
                                ? "10-Day Revisit"
                                : "Initial Inspection"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Middle Column: Farmer, Barangay & Crop */}
                      <div className="col-span-5 space-y-1.5">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                            Farmer Beneficiary &amp; Crop
                          </div>
                          <div className="font-bold text-neutral-950">
                            {item.report.farmer_name} &mdash;{" "}
                            <span className="font-semibold text-neutral-800">
                              {item.report.crop_type}
                            </span>
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                            Barangay &amp; GPS Coordinates
                          </div>
                          <div className="font-semibold text-neutral-900">
                            Brgy. {item.report.barangay}{" "}
                            <span className="font-mono text-[10px] font-normal text-neutral-600">
                              (
                              {formatCoords(
                                item.report.latitude,
                                item.report.longitude
                              )}
                              )
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Right Column: Field Sign-off Box */}
                      <div className="col-span-3 flex flex-col justify-between border-l border-neutral-200 pl-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                          Field Notes / Farmer Sign
                        </div>
                        <div className="mt-4 border-b border-dashed border-neutral-400" />
                        <div className="mt-1 text-[9px] text-neutral-500">
                          Progress: {item.completedSteps}/{item.totalSteps} steps
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Two-Column Official Signature Footer — Matches OCVAS Voucher */}
        <div className="mt-10 grid grid-cols-2 gap-12 pt-4 text-[11px]">
          <div>
            <div className="border-b border-neutral-900 pb-6" />
            <p className="mt-1.5 font-extrabold uppercase text-neutral-950">
              {expertName}
            </p>
            <p className="text-[10px] text-neutral-600">
              Field Verification Officer
            </p>
          </div>
          <div>
            <div className="border-b border-neutral-900 pb-6" />
            <p className="mt-1.5 font-extrabold text-neutral-950">
              OCVAS Supervising Agriculturist
            </p>
            <p className="text-[10px] text-neutral-600">
              OCVAS Supervising Agriculturist
            </p>
          </div>
        </div>
      </div>

      {/* =========================================================
          INTERACTIVE SCREEN VIEW (HIDDEN WHEN PRINTING)
         ========================================================= */}
      <div className="space-y-6 print:hidden">
        {/* Screen Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-alisto-muted">
              Field Expert &rsaquo; Field Schedule
            </p>
            <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-alisto-text">
              Field Verification Visit Schedule
            </h1>
            <p className="mt-0.5 text-xs text-alisto-muted">
              Grouped by day &middot; initial inspections &amp; 10-day revisits
              &middot; overdue visits flagged
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-alisto-surface-border bg-white p-1 text-xs">
              <button
                type="button"
                onClick={() => setFilterKind("all")}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  filterKind === "all"
                    ? "bg-alisto-primary text-alisto-cream"
                    : "text-alisto-muted hover:text-alisto-text"
                }`}
              >
                All Visits
              </button>
              <button
                type="button"
                onClick={() => setFilterKind("initial")}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  filterKind === "initial"
                    ? "bg-alisto-primary text-alisto-cream"
                    : "text-alisto-muted hover:text-alisto-text"
                }`}
              >
                Initial Inspections
              </button>
              <button
                type="button"
                onClick={() => setFilterKind("revisit")}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
                  filterKind === "revisit"
                    ? "bg-alisto-primary text-alisto-cream"
                    : "text-alisto-muted hover:text-alisto-text"
                }`}
              >
                <CalendarClock size={12} />
                <span>10-Day Revisits ({revisitCount})</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-white px-3.5 py-2 text-xs font-semibold text-alisto-primary shadow-xs transition hover:bg-alisto-pill-bg"
            >
              <Printer size={14} />
              <span>Print Route Sheet</span>
            </button>
          </div>
        </div>

        {/* Overdue Alert Banner */}
        {overdueCount > 0 && (
          <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-xs font-medium text-rose-800">
            <AlertTriangle size={15} className="shrink-0 text-rose-600" />
            <span>
              You have <strong>{overdueCount}</strong> overdue field{" "}
              {overdueCount === 1 ? "visit" : "visits"} requiring inspection or
              follow-up logging.
            </span>
          </div>
        )}

        {/* Active Day Cards */}
        {activeDayGroups.length === 0 ? (
          <div className="rounded-2xl border border-alisto-surface-border bg-white p-8 text-center text-xs text-alisto-muted">
            No upcoming field visits or 10-day revisits matching this filter.
          </div>
        ) : (
          activeDayGroups.map((group) => (
            <section
              key={group.dateIso}
              className={`overflow-hidden rounded-2xl border bg-white shadow-xs ${
                group.hasOverdue
                  ? "border-rose-300"
                  : "border-alisto-surface-border"
              }`}
            >
              <div
                className={`flex items-center justify-between border-b px-5 py-3.5 ${
                  group.hasOverdue
                    ? "border-rose-200 bg-rose-50/50"
                    : "border-alisto-surface-border bg-white"
                }`}
              >
                <h2
                  className={`text-sm font-bold ${
                    group.hasOverdue ? "text-rose-800" : "text-alisto-text"
                  }`}
                >
                  {group.headerLabel}
                </h2>
                <span className="text-[11px] font-semibold text-alisto-muted">
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "visit" : "visits"}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-alisto-surface-border text-[10px] font-bold uppercase tracking-wider text-alisto-muted">
                      <th className="px-5 py-2.5">Time</th>
                      <th className="px-4 py-2.5">Report</th>
                      <th className="px-4 py-2.5">Barangay &amp; GPS</th>
                      <th className="px-4 py-2.5">Crop &amp; Farmer</th>
                      <th className="px-4 py-2.5">Steps</th>
                      <th className="px-5 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-alisto-surface-border">
                    {group.items.map((item) => (
                      <tr
                        key={item.id}
                        onClick={() => onSelectCase?.(item.report)}
                        className={`transition ${
                          onSelectCase
                            ? "cursor-pointer hover:bg-alisto-bubble-bg/70"
                            : ""
                        }`}
                      >
                        <td className="whitespace-nowrap px-5 py-3.5 font-medium text-alisto-text">
                          {item.timeLabel}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <div className="font-bold text-alisto-text">
                            {item.report.reference_code}
                          </div>
                          {item.visitKind === "revisit" && (
                            <span className="mt-0.5 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              <CalendarClock size={10} />
                              10-Day Revisit
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-alisto-text">
                            Brgy. {item.report.barangay}
                          </div>
                          <div className="font-mono text-[11px] text-alisto-muted">
                            {formatCoords(
                              item.report.latitude,
                              item.report.longitude
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-alisto-text">
                          <strong className="font-semibold">
                            {item.report.crop_type}
                          </strong>{" "}
                          &bull; {item.report.farmer_name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-bold text-alisto-leaf">
                          {item.completedSteps}/{item.totalSteps}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              badgeStyles[item.statusTone]
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))
        )}

        {/* Completed Visits Section */}
        {completedVisits.length > 0 && (
          <section className="overflow-hidden rounded-2xl border border-alisto-surface-border bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-alisto-surface-border px-5 py-3.5">
              <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-alisto-text">
                <CheckCircle2 size={15} className="text-alisto-leaf" />
                <span>Completed visits</span>
              </h2>
              <span className="text-[11px] font-semibold text-alisto-muted">
                {completedVisits.length} completed
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-alisto-surface-border text-[10px] font-bold uppercase tracking-wider text-alisto-muted">
                    <th className="px-5 py-2.5">Time</th>
                    <th className="px-4 py-2.5">Report</th>
                    <th className="px-4 py-2.5">Barangay &amp; GPS</th>
                    <th className="px-4 py-2.5">Crop &amp; Farmer</th>
                    <th className="px-4 py-2.5">Steps</th>
                    <th className="px-5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-alisto-surface-border">
                  {completedVisits.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onSelectCase?.(item.report)}
                      className={`transition ${
                        onSelectCase
                          ? "cursor-pointer hover:bg-alisto-bubble-bg/70"
                          : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-alisto-text">
                        {item.timeLabel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="font-bold text-alisto-text">
                          {item.report.reference_code}
                        </div>
                        {item.visitKind === "revisit" && (
                          <span className="mt-0.5 inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            10-Day Revisit
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-alisto-text">
                          Brgy. {item.report.barangay}
                        </div>
                        <div className="font-mono text-[11px] text-alisto-muted">
                          {formatCoords(
                            item.report.latitude,
                            item.report.longitude
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-alisto-text">
                        <strong className="font-semibold">
                          {item.report.crop_type}
                        </strong>{" "}
                        &bull; {item.report.farmer_name}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-bold text-alisto-leaf">
                        {item.completedSteps}/{item.totalSteps}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            badgeStyles[item.statusTone]
                          }`}
                        >
                          {item.statusLabel}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}