import { useMemo, useState } from "react";

import {
  Printer,
  CalendarClock,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";

import {
  getCaseChecklistProgress,
  parseExpertNotes,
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

/* =========================================
   DATE AND TIME HELPERS
========================================= */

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
  if (!raw || /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return fallback;
  }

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

function getInitialVisitSlaDays(severity?: string | null): number {
  switch ((severity ?? "").toLowerCase()) {
    case "critical":
    case "high":
      return 1;

    default:
      return 3;
  }
}

function formatDayGroupHeading(
  dateIso: string,
  todayIso: string,
  hasOverdue: boolean,
): string {
  const [y, m, d] = dateIso.split("-").map(Number);

  const dt = new Date(Date.UTC(y, m - 1, d));

  const baseLabel = new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(dt);

  const tomorrowIso = addDaysIso(todayIso, 1);

  if (dateIso === todayIso) {
    return `${baseLabel} — Today`;
  }

  if (dateIso === tomorrowIso) {
    return `${baseLabel} — Tomorrow`;
  }

  if (hasOverdue) {
    return `${baseLabel} — Overdue`;
  }

  return baseLabel;
}

/* =========================================
   GPS COORDINATE FORMATTING
========================================= */

function formatCoords(lat?: number | null, lng?: number | null): string {
  if (typeof lat !== "number" || typeof lng !== "number") {
    return "GPS pending";
  }

  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";

  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

/* =========================================
   VISIT STATUS METADATA
========================================= */

function getStatusBadgeMeta(
  status: string,
  visitKind: VisitKind,
  isOverdue: boolean,
): {
  label: string;
  tone: ScheduledVisitItem["statusTone"];
} {
  const s = status.toLowerCase();

  if (s === "resolved") {
    return {
      label: "Resources Dispatched",
      tone: "green",
    };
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
    return {
      label: "10-Day Revisit",
      tone: "amber",
    };
  }

  return {
    label: "For Field Verification",
    tone: "blue",
  };
}

/* =========================================
   STATUS BADGE STYLING
========================================= */

const badgeTones: Record<ScheduledVisitItem["statusTone"], string> = {
  blue: "info",
  amber: "warning",
  purple: "success",
  green: "success",
  danger: "danger",
};

function badgeStyle(tone: string) {
  if (tone === "danger") {
    return {
      backgroundColor: "var(--expert-overdue-badge-bg)",

      color: "var(--expert-overdue-badge-text)",
    };
  }

  return {
    backgroundColor: `var(--expert-badge-${tone}-bg)`,

    color: `var(--expert-badge-${tone}-text)`,
  };
}

/* =========================================
   FIELD SCHEDULE VIEW
========================================= */

export default function FieldScheduleView({
  cases,
  expertName = "Assigned Field Specialist",
  onSelectCase,
}: FieldScheduleViewProps) {
  /* =========================================
     VISIT FILTER STATE

     Initial inspections remain in All Visits.
     Only their dedicated filter is removed.
  ========================================= */

  const [filterKind, setFilterKind] = useState<"all" | "revisit">("all");

  const todayIso = useMemo(() => getTodayManilaIso(), []);

  /* =========================================
     PREPARE SCHEDULED VISITS
  ========================================= */

  const { activeDayGroups, completedVisits, revisitCount, overdueCount } =
    useMemo(() => {
      const allItems: ScheduledVisitItem[] = [];

      for (const report of cases) {
        const progress = getCaseChecklistProgress(report);

        const parsedNotes = parseExpertNotes(
          report.expert_notes,
          report.revisit_date,
        );

        const statusLower = report.status.toLowerCase();

        const isResolved = statusLower === "resolved";

        const isVerifiedOrResolved =
          statusLower === "verified" || statusLower === "resolved";

        /* =====================================
         INITIAL FIELD VISIT

         Anchored to OCVAS assignment timestamp
         (falling back to created_at) with a
         severity-based inspection SLA window.
      ===================================== */

        const anchorTimestamp = parsedNotes.assignedAt || report.created_at;

        const initialDateIso = toManilaDateIso(anchorTimestamp) ?? todayIso;

        const initialTime = formatManilaTime(anchorTimestamp, "9:00 AM");

        const slaDays = getInitialVisitSlaDays(report.ai_severity);

        const initialDueDateIso = addDaysIso(initialDateIso, slaDays);

        const initialOverdue =
          !isVerifiedOrResolved && initialDueDateIso < todayIso;

        const initialBadge = getStatusBadgeMeta(
          report.status,
          "initial",
          initialOverdue,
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

        /* =====================================
         10-DAY FOLLOW-UP REVISIT
      ===================================== */

        if (report.revisit_date) {
          const revisitIso = toManilaDateIso(report.revisit_date);

          if (revisitIso) {
            const revisitOverdue = !isResolved && revisitIso < todayIso;

            const revisitBadge = getStatusBadgeMeta(
              isResolved ? "resolved" : "under_review",
              "revisit",
              revisitOverdue,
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

      /* =======================================
       APPLY VISIT FILTER
    ======================================= */

      const filtered = allItems.filter((item) =>
        filterKind === "all" ? true : item.visitKind === filterKind,
      );

      const active = filtered.filter((item) => !item.isCompleted);

      const completed = filtered
        .filter((item) => item.isCompleted)
        .sort((a, b) => b.dateIso.localeCompare(a.dateIso));

      /* =======================================
       GROUP ACTIVE VISITS BY DATE
    ======================================= */

      const groupMap = new Map<string, ScheduledVisitItem[]>();

      for (const item of active) {
        const list = groupMap.get(item.dateIso) ?? [];

        list.push(item);

        groupMap.set(item.dateIso, list);
      }

      const sortedGroups: DayGroup[] = Array.from(groupMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([dateIso, items]) => {
          const hasOverdue = items.some((item) => item.isOverdue);

          return {
            dateIso,

            headerLabel: formatDayGroupHeading(dateIso, todayIso, hasOverdue),

            hasOverdue,

            items,
          };
        });

      return {
        activeDayGroups: sortedGroups,

        completedVisits: completed,

        revisitCount: allItems.filter(
          (item) => item.visitKind === "revisit" && !item.isCompleted,
        ).length,

        overdueCount: active.filter((item) => item.isOverdue).length,
      };
    }, [cases, filterKind, todayIso]);

  /* =========================================
     VISIT FILTER OPTIONS

     Only two filters are displayed.
  ========================================= */

  const filters = [
    {
      value: "all",
      label: "All Visits",
    },
    {
      value: "revisit",
      label: `10-Day Revisits (${revisitCount})`,
    },
  ] as const;

  /* =========================================
     SHARED VISIT TABLE
  ========================================= */

  const renderVisitTable = (items: ScheduledVisitItem[]) => (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] border-collapse text-left text-[12px] text-(--expert-text)">
        {/* =================================
            TABLE HEADER
        ================================= */}

        <thead>
          <tr
            className="border-b text-[10px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: "var(--expert-table-header-bg)",

              color: "var(--expert-table-header-text)",

              borderColor: "var(--expert-border-strong)",
            }}
          >
            {[
              "Time",
              "Report",
              "Barangay & GPS",
              "Crop & Farmer",
              "Steps",
              "Status",
            ].map((heading) => (
              <th
                key={heading}
                scope="col"
                className="px-4 py-2.5"
                style={{
                  color: "var(--expert-table-header-text)",

                  backgroundColor: "var(--expert-table-header-bg)",
                }}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>

        {/* =================================
            TABLE BODY
        ================================= */}

        <tbody className="divide-y divide-(--expert-border)">
          {items.map((item) => (
            <tr
              key={item.id}
              onClick={() => onSelectCase?.(item.report)}
              className={`bg-(--expert-surface) even:bg-(--expert-surface-subtle) transition-colors ${
                onSelectCase
                  ? "cursor-pointer hover:bg-(--expert-card-selected-bg) even:hover:bg-(--expert-card-selected-bg)"
                  : ""
              }`}
            >
              {/* TIME */}

              <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-(--expert-text)">
                {item.timeLabel}
              </td>

              {/* REPORT REFERENCE */}

              <td className="whitespace-nowrap px-4 py-3">
                <div className="font-mono font-bold text-(--expert-text)">
                  {item.report.reference_code}
                </div>

                {item.visitKind === "revisit" && (
                  <span
                    className="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold leading-[16px]"
                    style={badgeStyle(item.isCompleted ? "success" : "warning")}
                  >
                    <CalendarClock size={11} aria-hidden="true" />
                    10-Day Revisit
                  </span>
                )}
              </td>

              {/* BARANGAY AND GPS */}

              <td className="px-4 py-3">
                <div className="font-semibold text-(--expert-text)">
                  Brgy. {item.report.barangay}
                </div>

                <div className="mt-0.5 font-mono text-[11px] text-(--expert-text-secondary)">
                  {formatCoords(item.report.latitude, item.report.longitude)}
                </div>
              </td>

              {/* CROP AND FARMER */}

              <td className="px-4 py-3 text-(--expert-text)">
                <strong className="font-semibold">
                  {item.report.crop_type}
                </strong>{" "}
                &bull; {item.report.farmer_name}
              </td>

              {/* VERIFICATION PROGRESS */}

              <td className="whitespace-nowrap px-4 py-3 font-bold tabular-nums text-(--expert-success)">
                {item.completedSteps}/{item.totalSteps}
              </td>

              {/* STATUS BADGE */}

              <td className="whitespace-nowrap px-4 py-3">
                <span
                  className="inline-flex min-h-[22px] items-center justify-center rounded-full border-0 px-2.5 py-0.5 text-[11px] font-semibold leading-[16px]"
                  style={badgeStyle(badgeTones[item.statusTone])}
                >
                  {item.statusLabel}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  /* =========================================
     PRINTABLE ROUTE SHEET METADATA
  ========================================= */

  const totalActiveCount = activeDayGroups.reduce(
    (acc, group) => acc + group.items.length,
    0,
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
      {/* =====================================
          DEDICATED PRINTABLE OCVAS
          FIELD ROUTE SHEET
      ===================================== */}

      <div className="hidden bg-white px-2 py-1 text-neutral-900 print:block">
        <style>{`
          @media print {
            @page {
              size: A4 portrait;
              margin: 14mm;
            }
          }
        `}</style>

        {/* OFFICIAL LETTERHEAD */}

        <div className="flex items-start justify-between gap-4 border-b-2 border-neutral-900 pb-3.5">
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-neutral-500">
              REPUBLIC OF THE PHILIPPINES &bull; CITY GOVERNMENT OF BATANGAS
            </p>

            <h1 className="mt-0.5 text-[16px] font-extrabold tracking-tight text-neutral-950">
              Office of the City Veterinary and Agricultural Services (OCVAS)
            </h1>

            <p className="mt-0.5 text-[11px] font-medium text-neutral-600">
              ALIS&apos;TO Official Field Verification &amp; 10-Day Revisit
              Route Sheet
            </p>
          </div>

          {/* ROUTE SUMMARY */}

          <div className="shrink-0 text-right">
            <div className="font-mono text-[12px] font-extrabold text-neutral-950">
              {totalActiveCount} ACTIVE{" "}
              {totalActiveCount === 1 ? "STOP" : "STOPS"}
            </div>

            <div className="mt-0.5 text-[10px] text-neutral-500">
              Generated: {generatedTimestamp}
            </div>

            <div className="mt-0.5 text-[10px] font-semibold text-neutral-700">
              10-Day Revisits: {revisitCount}
              &bull; Overdue: {overdueCount}
            </div>
          </div>
        </div>

        {/* ===================================
            PRINTABLE ROUTE CARDS
        =================================== */}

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
                {/* SCHEDULE DATE HEADER */}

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

                {/* INDIVIDUAL FARM STOPS */}

                <div className="divide-y divide-neutral-200">
                  {group.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-12 gap-3 py-3 first:pt-2.5 last:pb-0.5 text-[11px]"
                    >
                      {/* LEFT COLUMN */}

                      <div className="col-span-4 space-y-1.5">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                            Stop #{idx + 1}
                            &bull; Reference Code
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

                      {/* MIDDLE COLUMN */}

                      <div className="col-span-5 space-y-1.5">
                        <div>
                          <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                            Farmer Beneficiary &amp; Crop
                          </div>

                          <div className="font-bold text-neutral-950">
                            {item.report.farmer_name}
                            &mdash;{" "}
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
                                item.report.longitude,
                              )}
                              )
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* FIELD SIGN-OFF */}

                      <div className="col-span-3 flex flex-col justify-between border-l border-neutral-200 pl-3">
                        <div className="text-[9px] font-semibold uppercase tracking-wide text-neutral-500">
                          Field Notes / Farmer Sign
                        </div>

                        <div className="mt-4 border-b border-dashed border-neutral-400" />

                        <div className="mt-1 text-[9px] text-neutral-500">
                          Progress: {item.completedSteps}/{item.totalSteps}{" "}
                          steps
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ===================================
            OFFICIAL SIGNATURE FOOTER
        =================================== */}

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

      {/* =====================================
          INTERACTIVE SCREEN VIEW
          HIDDEN WHEN PRINTING
      ===================================== */}

      <div className="space-y-4 print:hidden">
        {/* ===================================
            SCHEDULE CONTROLS
        =================================== */}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] font-medium text-(--expert-text-secondary)">
            Inspection SLA: 1 day (Critical/High) &middot; 3 days
            (Moderate/Low)
          </p>

          <div className="flex max-w-full flex-wrap items-center gap-2">
            {/* =================================
                VISIT FILTERS

                All Visits
                10-Day Revisits
            ================================= */}

            <div
              role="group"
              aria-label="Visit filters"
              className="flex max-w-full flex-wrap items-center gap-1 rounded-[8px] border border-(--expert-border-strong) bg-(--expert-surface-subtle) p-1"
            >
              {filters.map((filter) => {
                const active = filterKind === filter.value;

                return (
                  <button
                    key={filter.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilterKind(filter.value)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] border px-2.5 py-1.5 font-semibold transition-colors"
                    style={{
                      fontSize: "12px",
                      lineHeight: "18px",

                      backgroundColor: active
                        ? "var(--expert-tab-active-bg)"
                        : "var(--expert-tab-inactive-bg)",

                      color: active
                        ? "var(--expert-tab-active-text)"
                        : "var(--expert-tab-inactive-text)",

                      borderColor: active
                        ? "var(--expert-tab-active-border)"
                        : "var(--expert-tab-inactive-border)",
                    }}
                  >
                    {filter.value === "revisit" && (
                      <CalendarClock
                        size={13}
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}

                    <span>{filter.label}</span>
                  </button>
                );
              })}
            </div>

            {/* PRINT ROUTE SHEET */}

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-(--expert-border-strong) bg-(--expert-surface) px-3 py-1.5 font-semibold text-(--expert-text) transition-colors hover:border-(--expert-primary) hover:bg-(--expert-surface-hover)"
              style={{
                fontSize: "12px",
                lineHeight: "18px",
              }}
            >
              <Printer size={14} strokeWidth={1.8} aria-hidden="true" />

              <span>Print Route Sheet</span>
            </button>
          </div>
        </div>

        {/* ===================================
            OVERDUE VISIT ALERT

            Retains all overdue visits.
            Muted red background.
            Charcoal text.
            Golden-yellow warning icon.
        =================================== */}

        {overdueCount > 0 && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-[8px] border px-4 py-3 text-[12px] font-medium leading-relaxed"
            style={{
              backgroundColor: "var(--expert-overdue-bg)",

              borderColor: "var(--expert-overdue-border)",

              color: "var(--expert-overdue-text)",
            }}
          >
            <AlertTriangle
              size={17}
              strokeWidth={2}
              className="shrink-0"
              style={{
                color: "var(--expert-overdue-icon)",
              }}
              aria-hidden="true"
            />

            <span
              style={{
                color: "var(--expert-overdue-text)",
              }}
            >
              You have{" "}
              <strong
                style={{
                  color: "var(--expert-overdue-text)",
                }}
              >
                {overdueCount}
              </strong>{" "}
              overdue field {overdueCount === 1 ? "visit" : "visits"} requiring
              inspection or follow-up logging.
            </span>
          </div>
        )}

        {/* ===================================
            ACTIVE DAY GROUPS
        =================================== */}

        {activeDayGroups.length === 0 ? (
          <div className="rounded-[10px] border border-(--expert-border-strong) bg-(--expert-surface) p-8 text-center text-[12px] text-(--expert-text-secondary)">
            No upcoming field visits or 10-day revisits matching this filter.
          </div>
        ) : (
          activeDayGroups.map((group) => (
            <section
              key={group.dateIso}
              className="overflow-hidden rounded-[10px] border bg-(--expert-surface) shadow-(--expert-shadow-sm)"
              style={{
                borderColor: group.hasOverdue
                  ? "var(--expert-overdue-border)"
                  : "var(--expert-border-strong)",
              }}
            >
              {/* =================================
                  DATE GROUP HEADER
              ================================= */}

              <div
                className="flex items-center justify-between gap-3 border-b px-4 py-3"
                style={{
                  backgroundColor: group.hasOverdue
                    ? "var(--expert-overdue-bg)"
                    : "var(--expert-surface-subtle)",

                  borderColor: group.hasOverdue
                    ? "var(--expert-overdue-border)"
                    : "var(--expert-border)",
                }}
              >
                <h2
                  className="text-[13px] font-bold"
                  style={{
                    color: group.hasOverdue
                      ? "var(--expert-overdue-text)"
                      : "var(--expert-text)",
                  }}
                >
                  {group.headerLabel}
                </h2>

                <span
                  className="shrink-0 text-[11px] font-semibold"
                  style={{
                    color: group.hasOverdue
                      ? "var(--expert-overdue-text)"
                      : "var(--expert-text-secondary)",
                  }}
                >
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "visit" : "visits"}
                </span>
              </div>

              {/* SCHEDULED VISITS TABLE */}

              {renderVisitTable(group.items)}
            </section>
          ))
        )}

        {/* ===================================
            COMPLETED VISITS
        =================================== */}

        {completedVisits.length > 0 && (
          <section
            className="overflow-hidden rounded-[10px] border bg-(--expert-surface) shadow-(--expert-shadow-sm)"
            style={{
              borderColor: "var(--expert-completed-border)",
            }}
          >
            {/* COMPLETED SECTION HEADER */}

            <div
              className="flex items-center justify-between gap-3 border-b px-4 py-3"
              style={{
                backgroundColor: "var(--expert-completed-bg)",

                borderColor: "var(--expert-completed-border)",
              }}
            >
              <h2
                className="inline-flex items-center gap-2 text-[13px] font-bold"
                style={{
                  color: "var(--expert-completed-text)",
                }}
              >
                <CheckCircle2
                  size={16}
                  strokeWidth={1.8}
                  style={{
                    color: "var(--expert-completed-icon)",
                  }}
                  aria-hidden="true"
                />

                <span>Completed visits</span>
              </h2>

              <span
                className="text-[11px] font-semibold"
                style={{
                  color: "var(--expert-completed-text)",
                }}
              >
                {completedVisits.length} completed
              </span>
            </div>

            {/* COMPLETED VISITS TABLE */}

            {renderVisitTable(completedVisits)}
          </section>
        )}
      </div>
    </div>
  );
}