import {
  Ban,
  UserPlus,
  CalendarClock,
  Check,
  ListChecks,
  ClipboardCheck,
  Clock,
} from "lucide-react";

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

/* SHARED STYLING */

const cardClass =
  "overflow-hidden rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] text-xs";

const headerClass =
  "flex flex-wrap items-center justify-between gap-2 border-b border-[var(--office-border-strong)] px-3.5 py-3";

const sectionTitleClass =
  "flex items-center gap-2 text-[12px] font-bold text-[color:var(--office-text)]";

const badgeClass =
  "inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-[11px] font-semibold";

const neutralBadge =
  "border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]";

const successBadge =
  "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]";

const warningBadge =
  "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]";

const dangerBadge =
  "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]";

const fieldLabelClass =
  "block text-[11px] font-bold text-[color:var(--office-text)]";

const fieldContentClass =
  "mt-1 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] p-3 leading-relaxed text-[color:var(--office-text)]";

const neutralHeaderBackground =
  "color-mix(in srgb, var(--office-surface) 88%, var(--office-text) 12%)";

const expertHeaderBackground =
  "color-mix(in srgb, var(--office-surface) 85%, #626F50 15%)";

export default function FieldValidationTab({
  report,
  experts,
}: FieldValidationTabProps) {
  const parsedNotes = parseExpertNotes(
    report.expert_notes,
    report.revisit_date,
  );

  const assignedExpertObj = experts.find(
    (e) => e.id === report.assigned_expert_id,
  );

  const notes = report.expert_notes ?? "";

  const extractTag = (prefix: string): string => {
    const match = notes.match(
      new RegExp(`${prefix.replace(/[[\]]/g, "\\$&")}\\s*([^\\n]+)`),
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

  /* FIELD VERIFICATION PROGRESS */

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
    (completedSteps / validationSteps.length) * 100,
  );

  const nextStep = isRejected
    ? undefined
    : validationSteps.find((step) => !step.done);

  return (
    <div className="space-y-3.5 text-[color:var(--office-text)]">
      {/* =========================================
          REJECTED REPORT NOTICE
      ========================================= */}

      {isRejected && (
        <div className="space-y-1.5 rounded-[10px] border border-[var(--office-danger)] bg-[var(--office-danger-bg)] p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[color:var(--office-danger)]">
            <Ban size={15} />
            <span>Field Validation Cancelled — Report Rejected</span>
          </div>

          <p className="leading-relaxed text-[color:var(--office-text)]">
            {parsedNotes.rejectionReason ||
              "This report was rejected during OCVAS desk review before field inspection."}
          </p>
        </div>
      )}

      {/* =========================================
          UNASSIGNED SPECIALIST NOTICE
      ========================================= */}

      {isUnassigned && (
        <div className="space-y-1.5 rounded-[10px] border border-[var(--office-warning)] bg-[var(--office-warning-bg)] p-3.5 text-xs">
          <div className="flex items-center gap-1.5 font-bold text-[color:var(--office-warning)]">
            <UserPlus size={15} />
            <span>Awaiting Field Specialist Assignment</span>
          </div>

          <p className="leading-relaxed text-[color:var(--office-text)]">
            No Field Expert is currently assigned to this report. Assign a
            specialist in <strong>Tab 1 (Assessment &amp; Assignment)</strong>{" "}
            to begin on-site crop validation.
          </p>
        </div>
      )}

      {/* =========================================
          FIELD VERIFICATION PROGRESS
      ========================================= */}

      <section className={cardClass}>
        {/* SECTION HEADER */}

        <div
          className={headerClass}
          style={{
            backgroundColor: neutralHeaderBackground,
          }}
        >
          <div className="min-w-0">
            <div className={sectionTitleClass}>
              <ListChecks size={16} strokeWidth={1.8} className="shrink-0" />

              <span>Field Verification Progress</span>
            </div>

            <p className="mt-1 pl-6 text-[11px] font-medium text-[color:var(--office-text-secondary)]">
              {assignedExpertObj?.full_name ??
                (report.assigned_expert_id
                  ? "Assigned Field Specialist"
                  : "Unassigned")}
            </p>
          </div>

          {/* PROGRESS COUNT */}

          <div className="shrink-0 text-right">
            <strong className="text-[14px] font-extrabold tabular-nums text-[color:var(--office-success)]">
              {completedSteps}/{validationSteps.length}
            </strong>

            <span className="ml-1 text-[11px] font-semibold tabular-nums text-[color:var(--office-text-secondary)]">
              ({progressPct}%)
            </span>
          </div>
        </div>

        {/* PROGRESS CONTENT */}

        <div className="space-y-3 p-3.5">
          {/* ASSIGNMENT DATE */}

          {report.assigned_expert_id && formattedAssignedAt && (
            <div className="flex items-center gap-1.5 text-[11px] text-[color:var(--office-text-secondary)]">
              <CalendarClock size={13} strokeWidth={1.8} />

              <span>Assigned on {formattedAssignedAt}</span>
            </div>
          )}

          {/* PROGRESS BAR */}

          <div
            role="progressbar"
            aria-label="Field verification progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
            className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--office-border)]"
          >
            <div
              className="h-full rounded-full bg-[#30755D] transition-all duration-300"
              style={{
                width: `${progressPct}%`,
              }}
            />
          </div>

          {/* =====================================
              NON-INTERACTIVE PROGRESS TIMELINE
          ===================================== */}

          <ol className="pt-1">
            {validationSteps.map((step, index) => {
              const isNext =
                !step.done && nextStep?.statusKey === step.statusKey;

              const isLast = index === validationSteps.length - 1;

              const nextIsDone = validationSteps[index + 1]?.done;

              return (
                <li key={step.statusKey} className="flex items-stretch gap-3">
                  {/* TIMELINE MARKER & CONNECTOR */}

                  <div className="flex w-6 shrink-0 flex-col items-center">
                    <span
                      className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        step.done
                          ? "border border-[#30755D] bg-[#30755D] text-white"
                          : isNext
                            ? "border-2 border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]"
                            : "border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-secondary)]"
                      }`}
                      aria-hidden="true"
                    >
                      {step.done ? (
                        <Check size={13} strokeWidth={2.5} />
                      ) : (
                        step.step
                      )}
                    </span>

                    {!isLast && (
                      <div
                        className={`min-h-4 w-0.5 flex-1 ${
                          step.done && nextIsDone
                            ? "bg-[#30755D]"
                            : "bg-[var(--office-border-strong)]"
                        }`}
                      />
                    )}
                  </div>

                  {/* STEP CONTENT */}

                  <div
                    className={`min-w-0 flex-1 pt-0.5 ${
                      isLast ? "pb-0.5" : "pb-4"
                    }`}
                  >
                    {/* STEP TITLE AND STATUS */}

                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span
                        className={`text-xs font-semibold ${
                          step.done || isNext
                            ? "text-[color:var(--office-text)]"
                            : "text-[color:var(--office-text-secondary)]"
                        }`}
                      >
                        {step.title}
                      </span>

                      <span
                        className={`shrink-0 text-[10px] font-semibold ${
                          step.done
                            ? "text-[color:var(--office-success)]"
                            : isNext
                              ? "text-[color:var(--office-warning)]"
                              : "text-[color:var(--office-text-secondary)]"
                        }`}
                      >
                        {step.done
                          ? "Completed"
                          : isRejected
                            ? "Cancelled"
                            : isNext
                              ? "Next Step"
                              : "Pending"}
                      </span>
                    </div>

                    {/* STEP DESCRIPTION */}

                    <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                      {step.description}
                    </p>

                    {/* STEP TIMESTAMP */}

                    {step.dateBadge && (
                      <div className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-[color:var(--office-text-secondary)]">
                        <Clock
                          size={11}
                          strokeWidth={1.8}
                          className="shrink-0"
                        />

                        <span>{step.dateBadge}</span>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* =========================================
          EXPERT VALIDATION SUMMARY
      ========================================= */}

      <section className={cardClass}>
        {/* SECTION HEADER */}

        <div
          className={headerClass}
          style={{
            backgroundColor: expertHeaderBackground,
          }}
        >
          <div className="min-w-0">
            <div className={sectionTitleClass}>
              <ClipboardCheck
                size={16}
                strokeWidth={1.8}
                className="shrink-0 text-[color:var(--office-text)]"
              />

              <span>Expert Validation Summary</span>
            </div>

            {formattedFindingsAt && !isUnassigned && (
              <div className="mt-1 flex items-center gap-1.5 pl-6 text-[10px] text-[color:var(--office-text-secondary)]">
                <Clock size={11} />

                <span>Inspected {formattedFindingsAt}</span>
              </div>
            )}
          </div>

          {/* ENDORSEMENT STATUS */}

          <span
            className={`${badgeClass} ${
              isRejected
                ? dangerBadge
                : isUnassigned
                  ? warningBadge
                  : isResolved
                    ? successBadge
                    : warningBadge
            }`}
          >
            {isResolved && !isRejected && <Check size={12} strokeWidth={2} />}

            {isRejected
              ? "Closed (Rejected)"
              : isUnassigned
                ? "Unassigned"
                : isResolved
                  ? "Endorsed for Resources"
                  : "Awaiting Expert Endorsement"}
          </span>
        </div>

        {/* EXPERT FINDINGS */}

        <div className="space-y-3 p-3.5">
          {/* ON-SITE VERIFICATION FINDINGS */}

          <div>
            <span className={fieldLabelClass}>
              On-Site Verification Findings
            </span>

            <p className={fieldContentClass}>
              {(!isUnassigned && parsedNotes.findings) ||
                (isRejected
                  ? "No on-site inspection conducted."
                  : isUnassigned
                    ? "Assign a Field Specialist first to record on-site verification findings."
                    : "Awaiting on-site validation notes from assigned Field Verifier.")}
            </p>
          </div>

          {/* RECOMMENDED PREVENTIVE / FIELD ACTION */}

          <div>
            <span className={fieldLabelClass}>
              Recommended Preventive / Field Action
            </span>

            <p className={fieldContentClass}>
              {(!isUnassigned && parsedNotes.recommendedAction) ||
                (isRejected
                  ? "No field recommendation required."
                  : isUnassigned
                    ? "Pending specialist assignment."
                    : "Pending specialist field recommendation.")}
            </p>
          </div>
        </div>
      </section>

      {/* =========================================
          10-DAY FOLLOW-UP REVISIT SCHEDULE
      ========================================= */}

      <section className={cardClass}>
        {/* SECTION HEADER */}

        <div
          className={headerClass}
          style={{
            backgroundColor: neutralHeaderBackground,
          }}
        >
          <div className={sectionTitleClass}>
            <CalendarClock size={16} strokeWidth={1.8} className="shrink-0" />

            <span>10-Day Follow-Up Revisit Schedule</span>
          </div>

          {/* FOLLOW-UP STATUS */}

          <span
            className={`${badgeClass} ${
              isRevisitCompleted
                ? successBadge
                : hasRevisit
                  ? warningBadge
                  : neutralBadge
            }`}
          >
            {isRevisitCompleted && <Check size={12} strokeWidth={2} />}

            {isRevisitCompleted
              ? "Follow-Up Completed"
              : hasRevisit
                ? "Scheduled (+10 Days)"
                : "Not Required"}
          </span>
        </div>

        {/* FOLLOW-UP CONTENT */}

        <div className="space-y-3 p-3.5">
          {hasRevisit ? (
            <div
              className={`flex items-start gap-2.5 rounded-md border p-3 ${
                isRevisitCompleted ? successBadge : warningBadge
              }`}
            >
              <CalendarClock
                size={17}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0"
              />

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold">Revisit Date</p>

                <p className="mt-0.5 text-[12px] font-bold text-[color:var(--office-text)]">
                  {report.revisit_date ?? "Pending date"}
                </p>

                <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                  {isRevisitCompleted
                    ? "Follow-up inspection completed by Field Expert."
                    : "Scheduled by Field Expert for post-inspection follow-up."}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-[color:var(--office-text-secondary)]">
              No 10-day follow-up revisit scheduled by Field Expert.
            </p>
          )}

          {/* FOLLOW-UP OBSERVATIONS */}

          {!isUnassigned && parsedNotes.followUpNotes && (
            <div>
              <span className={fieldLabelClass}>
                10-Day Revisit Observations &amp; Crop Recovery Notes
              </span>

              <p className={fieldContentClass}>{parsedNotes.followUpNotes}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
