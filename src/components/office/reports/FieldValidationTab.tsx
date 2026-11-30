import { Ban, UserPlus, CalendarClock } from "lucide-react";
import { parseExpertNotes } from "../../../lib/services/expert";
import {
  OFFICE_WORKFLOW_STEPS,
  formatAuditDateTime,
  type ReportTimelineStatus,
} from "../../../lib/services/office/officeHelpers";
import type { OfficeReportItem } from "../../../lib/services/office/types";
import type { ExpertWithCaseload } from "../dashboard/FieldExpertsList";

const STATUS_STAGE_ORDER: Record<ReportTimelineStatus, number> = {
  pending: 1,
  under_review: 2,
  needs_info: 3,
  verified: 4,
  resolved: 5,
  rejected: 1,
};

interface FieldValidationTabProps {
  report: OfficeReportItem;
  experts: ExpertWithCaseload[];
  onRefresh?: () => Promise<void>;
}

export default function FieldValidationTab({
  report,
  experts,
}: FieldValidationTabProps) {
  const parsedNotes = parseExpertNotes(report.expert_notes, report.revisit_date);
  const assignedExpertObj = experts.find(
    (e) => e.id === report.assigned_expert_id
  );

  const notes = report.expert_notes ?? "";
  const extractTag = (prefix: string): string => {
    const match = notes.match(
      new RegExp(`${prefix.replace(/[[\]]/g, "\\$&")}\\s*([^\\n]+)`)
    );
    return match?.[1]?.trim() ?? "";
  };

  const assignedAtIso =
    extractTag("[Expert Assigned At]:") ||
    (report.assigned_expert_id ? report.assessment_updated_at : null);
  const findingsAtIso = extractTag("[Expert Findings At]:") || null;

  const formattedAssignedAt = formatAuditDateTime(assignedAtIso);
  const formattedFindingsAt = formatAuditDateTime(findingsAtIso);
  const formattedSubmittedAt = formatAuditDateTime(report.created_at);

  const normalizedStatus = report.status.toLowerCase() as ReportTimelineStatus;
  const isRejected = normalizedStatus === "rejected";
  const isResolved = ["verified", "resolved"].includes(normalizedStatus);
  const isUnassigned = !report.assigned_expert_id && !isRejected && !isResolved;

  const currentStage = isUnassigned
    ? 1
    : (STATUS_STAGE_ORDER[normalizedStatus] ??
      (report.assigned_expert_id ? 2 : 1));

  const isRevisitCompleted =
    parsedNotes.followUpStatus === "Follow-Up Completed";
  const hasRevisit =
    Boolean(report.revisit_date) ||
    parsedNotes.followUpStatus !== "Not Required";

  const hasActualExpertFindings =
    Boolean(report.assigned_expert_id) &&
    (Boolean(parsedNotes.findings) || Boolean(parsedNotes.recommendedAction));

  const validationSteps = OFFICE_WORKFLOW_STEPS.map((item) => {
    const done =
      !isRejected &&
      (item.step <= currentStage ||
        (item.step === 2 && Boolean(report.assigned_expert_id)) ||
        (item.step === 3 && hasActualExpertFindings));

    let dateBadge = "";
    if (done) {
      if (item.step === 1 && formattedSubmittedAt) {
        dateBadge = formattedSubmittedAt;
      } else if (item.step === 2 && formattedAssignedAt) {
        dateBadge = `Assigned: ${formattedAssignedAt}`;
      } else if (item.step === 3 && formattedFindingsAt) {
        dateBadge = `Logged: ${formattedFindingsAt}`;
      }
    }

    return {
      ...item,
      done,
      dateBadge,
    };
  });

  const completedSteps = validationSteps.filter((s) => s.done).length;
  const progressPct = Math.round(
    (completedSteps / validationSteps.length) * 100
  );

  return (
    <div className="space-y-4">
      {isRejected && (
        <div className="space-y-1 rounded-2xl border border-alisto-danger/25 bg-alisto-danger/5 p-4 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-alisto-danger">
            <Ban size={14} />
            <span>Field Validation Cancelled — Report Rejected</span>
          </div>
          <p className="leading-relaxed text-alisto-text">
            {parsedNotes.rejectionReason ||
              "This report was rejected during OCVAS desk review before field inspection."}
          </p>
        </div>
      )}

      {isUnassigned && (
        <div className="space-y-1 rounded-2xl border border-amber-300/70 bg-amber-50 p-4 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-amber-900">
            <UserPlus size={14} />
            <span>Awaiting Field Specialist Assignment</span>
          </div>
          <p className="leading-relaxed text-amber-800">
            No Field Expert is currently assigned to this report. Assign a
            specialist in <strong>Tab 1 (Assessment &amp; Assignment)</strong>{" "}
            to begin on-site crop validation.
          </p>
        </div>
      )}

      {/* 5-Step Field Verification Checklist */}
      <div className="space-y-2.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <strong className="text-alisto-primary">
              5-Step Field Verification Checklist (
              {assignedExpertObj?.full_name ?? "Unassigned"})
            </strong>
            {report.assigned_expert_id && formattedAssignedAt && (
              <div className="mt-0.5 flex items-center gap-1 text-[11px] text-alisto-muted">
                <CalendarClock size={11} />
                <span>Assigned on {formattedAssignedAt}</span>
              </div>
            )}
          </div>
          <strong className="text-alisto-green">
            {completedSteps}/5 ({progressPct}%)
          </strong>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full border border-alisto-surface-border bg-white">
          <div
            className="h-full bg-alisto-leaf transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-2.5 pt-1">
          {validationSteps.map((step) => (
            <div
              key={step.statusKey}
              className={`flex items-start gap-2.5 text-xs ${
                step.done ? "text-alisto-text" : "text-alisto-muted"
              }`}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-extrabold ${
                  step.done
                    ? "bg-alisto-leaf text-white"
                    : "border border-alisto-surface-border bg-white"
                }`}
              >
                {step.done ? "✓" : ""}
              </span>
              <div className="min-w-0 flex-1 leading-snug">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className={step.done ? "font-semibold" : "font-medium"}>
                    {step.step}. {step.title}
                  </span>
                  {step.dateBadge && (
                    <span className="rounded-full border border-alisto-surface-border bg-white px-2 py-0.5 text-[10.5px] font-medium text-alisto-muted">
                      {step.dateBadge}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-[11px] text-alisto-muted">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expert Validation Summary */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-alisto-primary">
              Expert Validation Summary
            </strong>
            {formattedFindingsAt && !isUnassigned && (
              <span className="ml-2 text-[11px] text-alisto-muted">
                • Inspected {formattedFindingsAt}
              </span>
            )}
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isRejected
                ? "bg-alisto-danger/10 text-alisto-danger"
                : isUnassigned
                  ? "bg-amber-100 text-amber-800"
                  : isResolved
                    ? "bg-green-100 text-green-800"
                    : "bg-alisto-pill-bg text-alisto-muted"
            }`}
          >
            {isRejected
              ? "Closed (Rejected)"
              : isUnassigned
                ? "Unassigned"
                : isResolved
                  ? "Endorsed for Resources ✓"
                  : "Awaiting Expert Endorsement"}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-alisto-muted">
            On-Site Verification Findings
          </span>
          <p className="mt-1 rounded-xl border border-alisto-surface-border bg-white p-3 leading-relaxed text-alisto-text">
            {(!isUnassigned && parsedNotes.findings) ||
              (isRejected
                ? "No on-site inspection conducted."
                : isUnassigned
                  ? "Assign a Field Specialist first to record on-site verification findings."
                  : "Awaiting on-site validation notes from assigned Field Verifier.")}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-alisto-muted">
            Recommended Preventive / Field Action
          </span>
          <p className="mt-1 rounded-xl border border-alisto-surface-border bg-white p-3 leading-relaxed text-alisto-text">
            {(!isUnassigned && parsedNotes.recommendedAction) ||
              (isRejected
                ? "No field recommendation required."
                : isUnassigned
                  ? "Pending specialist assignment."
                  : "Pending specialist field recommendation.")}
          </p>
        </div>
      </div>

      {/* 10-Day Follow-Up Revisit Schedule & Findings */}
      <div className="space-y-2.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex items-center justify-between">
          <strong className="text-alisto-primary">
            10-Day Follow-Up Revisit Schedule
          </strong>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isRevisitCompleted
                ? "bg-green-100 text-green-800"
                : hasRevisit
                  ? "bg-sky-100 text-sky-800"
                  : "bg-alisto-pill-bg text-alisto-muted"
            }`}
          >
            {isRevisitCompleted
              ? "Follow-Up Completed ✓"
              : hasRevisit
                ? "Scheduled (+10 Days)"
                : "Not Required"}
          </span>
        </div>

        <p className="text-alisto-muted">
          {hasRevisit ? (
            <>
              Revisit Date:{" "}
              <strong>{report.revisit_date ?? "Pending date"}</strong> —{" "}
              {isRevisitCompleted
                ? "Follow-up inspection completed by Field Expert."
                : "Scheduled by Field Expert for post-inspection follow-up."}
            </>
          ) : (
            "No 10-day follow-up revisit scheduled by Field Expert."
          )}
        </p>

        {!isUnassigned && parsedNotes.followUpNotes && (
          <div>
            <span className="block text-[11px] font-bold text-alisto-muted">
              10-Day Revisit Observations &amp; Crop Recovery Notes
            </span>
            <p className="mt-1 rounded-xl border border-alisto-surface-border bg-white p-3 leading-relaxed text-alisto-text">
              {parsedNotes.followUpNotes}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}