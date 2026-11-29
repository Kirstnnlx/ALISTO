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

function getSeverityClasses(sev: string) {
  const s = sev.toLowerCase();
  if (s === "critical")
    return "border-alisto-danger/30 bg-alisto-danger/10 text-alisto-danger";
  if (s === "high")
    return "border-alisto-terracotta/40 bg-alisto-terracotta/10 text-alisto-terracotta-dark";
  if (s === "low") return "border-sky-300 bg-sky-50 text-sky-800";
  return "border-alisto-amber/50 bg-alisto-amber/20 text-alisto-earth";
}

export default function AssignedCasesList({
  allCases,
  displayedCases,
  queueFilter,
  onQueueFilterChange,
  selectedCaseId,
  onSelectCase,
}: AssignedCasesListProps) {
  const activeCount = allCases.filter(
    (c) => c.status.toLowerCase() !== "resolved"
  ).length;

  return (
    <div className="space-y-2.5">
      {/* Queue Filter Toggle */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => onQueueFilterChange("ACTIVE")}
          className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
            queueFilter === "ACTIVE"
              ? "bg-alisto-primary text-white shadow-2xs"
              : "border border-alisto-surface-border bg-white text-alisto-text hover:border-alisto-primary/40"
          }`}
        >
          Active Queue ({activeCount})
        </button>
        <button
          type="button"
          onClick={() => onQueueFilterChange("ALL")}
          className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
            queueFilter === "ALL"
              ? "bg-alisto-primary text-white shadow-2xs"
              : "border border-alisto-surface-border bg-white text-alisto-text hover:border-alisto-primary/40"
          }`}
        >
          All Assigned ({allCases.length})
        </button>
      </div>

      {/* Case Cards */}
      {displayedCases.length === 0 ? (
        <div className="rounded-2xl border border-alisto-surface-border bg-white p-6 text-center text-xs text-alisto-muted">
          No assigned cases in this queue.
        </div>
      ) : (
        displayedCases.map((item) => {
          const isSelected = item.id === selectedCaseId;
          const { completedCount, totalCount } = getCaseChecklistProgress(item);
          const { assignedAt } = parseExpertNotes(
            item.expert_notes,
            item.revisit_date
          );
          const displayDate = formatAuditDateOnly(
            assignedAt || item.created_at
          );

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectCase(item.id)}
              className={`w-full rounded-2xl bg-white p-3.5 text-left shadow-2xs transition ${
                isSelected
                  ? "border-2 border-alisto-terracotta-dark"
                  : "border border-alisto-surface-border hover:border-alisto-primary/40"
              }`}
            >
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-mono text-[11px] font-bold text-alisto-primary">
                  {item.reference_code}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10.5px] font-bold ${getSeverityClasses(
                    item.ai_severity
                  )}`}
                >
                  {item.severity_confirmed
                    ? `✓ ${item.ai_severity}`
                    : `Unverified AI • ${item.ai_severity}`}
                </span>
              </div>

              <div className="text-[13px] font-bold capitalize text-alisto-text">
                {item.crop_type} — Brgy. {item.barangay}
              </div>

              <div className="mt-0.5 font-mono text-[10.5px] text-alisto-muted">
                {item.latitude != null && item.longitude != null
                  ? `${item.latitude.toFixed(4)}° N, ${item.longitude.toFixed(4)}° E`
                  : "GPS Pending"}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="rounded-lg bg-alisto-terracotta/15 px-2 py-0.5 text-[10.5px] font-semibold text-alisto-terracotta-dark">
                  {item.requested_action}
                </span>
                <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[10.5px] font-bold capitalize text-sky-800">
                  {item.status.replace("_", " ")}
                </span>
              </div>

              <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-alisto-surface-border pt-2 text-[11px] text-alisto-muted">
                <span className="truncate">
                  {item.farmer_name}
                  {displayDate && (
                    <>
                      {" "}
                      • {assignedAt ? "Assigned" : "Submitted"} {displayDate}
                    </>
                  )}
                </span>
                <strong className="shrink-0 text-alisto-green">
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