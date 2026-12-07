import { MapPin, Inbox } from "lucide-react";

import {
  getCaseChecklistProgress,
  parseExpertNotes,
} from "../../../lib/services/expert";

import { formatAuditDateOnly } from "../../../lib/services/office/officeHelpers";

import type {
  ExpertAssignedCase,
  ExpertQueueFilter,
} from "../../../lib/services/expert";

interface AssignedCasesListProps {
  allCases: ExpertAssignedCase[];
  displayedCases: ExpertAssignedCase[];
  queueFilter: ExpertQueueFilter;
  onQueueFilterChange: (filter: ExpertQueueFilter) => void;
  selectedCaseId: string | null;
  onSelectCase: (id: string) => void;
}

/* =========================================
   SHARED BADGE STYLING
========================================= */

const badgeColors = {
  warning: {
    backgroundColor: "var(--expert-badge-warning-bg)",
    color: "var(--expert-badge-warning-text)",
  },

  info: {
    backgroundColor: "var(--expert-badge-info-bg)",
    color: "var(--expert-badge-info-text)",
  },

  success: {
    backgroundColor: "var(--expert-badge-success-bg)",
    color: "var(--expert-badge-success-text)",
  },

  danger: {
    backgroundColor: "var(--expert-badge-danger-bg)",
    color: "var(--expert-badge-danger-text)",
  },

  neutral: {
    backgroundColor: "var(--expert-badge-neutral-bg)",
    color: "var(--expert-badge-neutral-text)",
  },
};

const pillClass =
  "inline-flex min-h-[21px] max-w-full items-center justify-center rounded-full border-0 px-2.5 py-0.5 text-[10.5px] font-semibold leading-[16px]";

/* =========================================
   SEVERITY BADGE COLORS
========================================= */

function getSeverityStyle(severity: string) {
  switch (severity.toLowerCase()) {
    case "critical":
    case "high":
      return badgeColors.danger;

    case "moderate":
    case "medium":
      return badgeColors.warning;

    case "low":
      return badgeColors.info;

    default:
      return badgeColors.warning;
  }
}

/* =========================================
   REPORT STATUS BADGE COLORS
========================================= */

function getStatusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "pending":
    case "needs_info":
      return badgeColors.warning;

    case "under_review":
      return badgeColors.info;

    case "verified":
    case "resolved":
      return badgeColors.success;

    case "rejected":
      return badgeColors.danger;

    default:
      return badgeColors.neutral;
  }
}

/* =========================================
   ASSIGNED CASES LIST
========================================= */

export default function AssignedCasesList({
  allCases,
  displayedCases,
  queueFilter,
  onQueueFilterChange,
  selectedCaseId,
  onSelectCase,
}: AssignedCasesListProps) {
  /* =========================================
     ACTIVE CASE COUNT
  ========================================= */

  const activeCount = allCases.filter(
    (c) => !["resolved", "rejected"].includes(c.status.toLowerCase()),
  ).length;

  /* =========================================
     QUEUE FILTER OPTIONS
  ========================================= */

  const filters = [
    {
      value: "ACTIVE",
      label: "Active Queue",
      count: activeCount,
    },
    {
      value: "ALL",
      label: "All Assigned",
      count: allCases.length,
    },
  ] as const;

  return (
    <div className="min-w-0 space-y-2.5">
      {/* =====================================
          QUEUE FILTER TOGGLE
      ===================================== */}

      <div
        role="group"
        aria-label="Assigned case filters"
        className="grid grid-cols-2 gap-1.5"
      >
        {filters.map((filter) => {
          const isActive = queueFilter === filter.value;

          return (
            <button
              key={filter.value}
              type="button"
              aria-pressed={isActive}
              onClick={() => onQueueFilterChange(filter.value)}
              className={`inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-1 rounded-[6px] border px-2.5 py-2 font-semibold transition-colors ${
                isActive
                  ? "border-[var(--expert-tab-active-border)] bg-[var(--expert-tab-active-bg)] text-[color:var(--expert-tab-active-text)]"
                  : "border-[var(--expert-border-strong)] bg-[var(--expert-surface)] text-[color:var(--expert-text)] hover:border-[var(--expert-primary)] hover:bg-[var(--expert-surface-hover)]"
              }`}
              style={{
                fontSize: "11px",
                lineHeight: "17px",
              }}
            >
              {filter.label}

              <span className="tabular-nums">({filter.count})</span>
            </button>
          );
        })}
      </div>

      {/* =====================================
          EMPTY QUEUE STATE
      ===================================== */}

      {displayedCases.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-[10px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface)] px-5 py-8 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] bg-[var(--expert-surface-subtle)]">
            <Inbox
              size={21}
              strokeWidth={1.6}
              className="text-[color:var(--expert-text-secondary)]"
              aria-hidden="true"
            />
          </div>

          <p className="text-[12px] font-medium text-[color:var(--expert-text-secondary)]">
            No assigned cases in this queue.
          </p>
        </div>
      ) : (
        /* ===================================
           ASSIGNED CASE CARDS
        =================================== */

        displayedCases.map((item) => {
          const isSelected = item.id === selectedCaseId;

          const { completedCount, totalCount } = getCaseChecklistProgress(item);

          const { assignedAt } = parseExpertNotes(
            item.expert_notes,
            item.revisit_date,
          );

          const displayDate = formatAuditDateOnly(
            assignedAt || item.created_at,
          );

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCase(item.id)}
              className={`block w-full min-w-0 cursor-pointer rounded-[10px] border p-3.5 text-left shadow-[var(--expert-shadow-sm)] transition-colors ${
                isSelected
                  ? "border-[var(--expert-card-selected-border)] bg-[var(--expert-card-selected-bg)] ring-1 ring-[var(--expert-card-selected-border)]"
                  : "border-[var(--expert-border-strong)] bg-[var(--expert-surface)] hover:border-[var(--expert-primary)] hover:bg-[var(--expert-surface-hover)]"
              }`}
            >
              {/* =============================
                  REFERENCE AND SEVERITY
              ============================= */}

              <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                {/* REFERENCE CODE */}

                <span className="font-mono text-[11px] font-bold tracking-tight text-[color:var(--expert-text)]">
                  {item.reference_code}
                </span>

                {/* SEVERITY BADGE */}

                <span
                  className={`${pillClass} shrink-0`}
                  style={getSeverityStyle(item.ai_severity)}
                >
                  {item.severity_confirmed
                    ? `✓ ${item.ai_severity}`
                    : `Unverified AI • ${item.ai_severity}`}
                </span>
              </div>

              {/* =============================
                  CROP AND BARANGAY
              ============================= */}

              <div className="text-[13px] font-bold capitalize leading-snug text-[color:var(--expert-text)]">
                {item.crop_type} — Brgy. {item.barangay}
              </div>

              {/* =============================
                  GPS COORDINATES
              ============================= */}

              <div className="mt-1.5 flex items-center gap-1.5">
                <MapPin
                  size={12}
                  strokeWidth={1.8}
                  className="shrink-0 text-[color:var(--expert-text-secondary)]"
                  aria-hidden="true"
                />

                <span className="font-mono text-[10.5px] leading-normal text-[color:var(--expert-text-secondary)]">
                  {item.latitude != null && item.longitude != null
                    ? `${item.latitude.toFixed(4)}° N, ${item.longitude.toFixed(4)}° E`
                    : "GPS Pending"}
                </span>
              </div>

              {/* =============================
                  REPORT PURPOSE AND STATUS
              ============================= */}

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {/* REQUESTED ACTION BADGE */}

                <span className={pillClass} style={badgeColors.neutral}>
                  {item.requested_action}
                </span>

                {/* REPORT STATUS BADGE */}

                <span
                  className={`${pillClass} capitalize`}
                  style={getStatusStyle(item.status)}
                >
                  {item.status.toLowerCase() === "needs_info"
                    ? "field inspection"
                    : item.status.replace(/_/g, " ")}
                </span>
              </div>

              {/* =============================
                  CASE CARD FOOTER
              ============================= */}

              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--expert-border)] pt-2.5">
                {/* FARMER AND ASSIGNED DATE */}

                <span
                  className="min-w-0 truncate text-[10.5px] font-medium leading-normal text-[color:var(--expert-text-secondary)]"
                  title={`${item.farmer_name}${
                    displayDate
                      ? ` • ${
                          assignedAt ? "Assigned" : "Submitted"
                        } ${displayDate}`
                      : ""
                  }`}
                >
                  {item.farmer_name}

                  {displayDate && (
                    <>
                      {" "}
                      • {assignedAt ? "Assigned" : "Submitted"} {displayDate}
                    </>
                  )}
                </span>

                {/* VERIFICATION PROGRESS */}

                <strong className="shrink-0 whitespace-nowrap text-[11px] font-bold tabular-nums text-[color:var(--expert-success)]">
                  {completedCount}/{totalCount} verified
                </strong>
              </div>
            </button>
          );
        })
      )}
    </div>
  );
}
