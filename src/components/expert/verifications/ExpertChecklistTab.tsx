import { useState, useMemo } from "react";

import {
  Loader2,
  CalendarClock,
  CheckCircle2,
  Check,
  Lock,
  CircleAlert,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

import type { ReportTimelineStatus } from "../../../lib/services/office";

import { formatAuditDateTime } from "../../../lib/services/office/officeHelpers";

import {
  EXPERT_FIELD_STEPS,
  addDaysToIsoDate,
  getCaseStageIndex,
  saveExpertFieldVerification,
  parseExpertNotes,
  serializeExpertNotes,
  type ExpertAssignedCase,
  type FollowUpStatus,
} from "../../../lib/services/expert";

interface ExpertChecklistTabProps {
  report: ExpertAssignedCase;
  onRefresh: () => Promise<void>;
}

/* =========================================
   SHARED FORM STYLING
========================================= */

const sectionClass =
  "space-y-3 rounded-[10px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface-subtle)] p-4";

const labelClass =
  "mb-1.5 block text-[12px] font-semibold text-[color:var(--expert-text)]";

const secondaryLabelClass =
  "mb-1.5 block text-[11px] font-semibold text-[color:var(--expert-text-secondary)]";

const fieldClass =
  "w-full rounded-[8px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface)] px-3 py-2.5 text-[12px] leading-relaxed text-[color:var(--expert-text)] placeholder:text-[color:var(--expert-text-muted)] transition-colors focus:border-[var(--expert-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--expert-primary)]";

const secondaryButtonClass =
  "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface)] px-3 py-2 font-semibold text-[color:var(--expert-text)] transition-colors hover:border-[var(--expert-primary)] hover:bg-[var(--expert-surface-hover)]";

const fieldStyle = {
  fontSize: "12px",
  lineHeight: "19px",
};

const FOLLOW_UP_OPTIONS = [
  {
    value: "Not Required",
    label: "No Revisit",
  },
  {
    value: "Scheduled (+10 Days)",
    label: "Scheduled (+10d)",
  },
  {
    value: "Follow-Up Completed",
    label: "Completed",
  },
] as const;

/* =========================================
   EXPERT CHECKLIST TAB
========================================= */

export default function ExpertChecklistTab({
  report,
  onRefresh,
}: ExpertChecklistTabProps) {
  const initialStage = Math.max(2, getCaseStageIndex(report.status));

  const parsedNotes = parseExpertNotes(
    report.expert_notes,
    report.revisit_date,
  );

  /* =========================================
     VERIFICATION FORM STATE
  ========================================= */

  const [selectedStep, setSelectedStep] = useState<number>(initialStage);

  const [findings, setFindings] = useState<string>(parsedNotes.findings);

  const [recommendedAction, setRecommendedAction] = useState<string>(
    parsedNotes.recommendedAction,
  );

  const [followUpScheduled, setFollowUpScheduled] = useState<boolean>(
    Boolean(report.revisit_date) ||
      parsedNotes.followUpStatus !== "Not Required",
  );

  const [revisitDate, setRevisitDate] = useState<string>(
    report.revisit_date || addDaysToIsoDate(new Date().toISOString(), 10),
  );

  const [followUpStatus, setFollowUpStatus] = useState<FollowUpStatus>(
    parsedNotes.followUpStatus,
  );

  const [followUpNotes, setFollowUpNotes] = useState<string>(
    parsedNotes.followUpNotes,
  );

  const [endorseForResources, setEndorseForResources] = useState<boolean>(
    ["verified", "resolved"].includes(report.status.toLowerCase()),
  );

  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  /* =========================================
     FORMATTED AUDIT TIMESTAMPS
  ========================================= */

  const formattedSubmittedAt = formatAuditDateTime(report.created_at);

  const formattedAssignedAt = formatAuditDateTime(parsedNotes.assignedAt);

  const formattedFindingsAt = formatAuditDateTime(parsedNotes.findingsLoggedAt);

  const formattedEndorsedAt = formatAuditDateTime(parsedNotes.endorsedAt);

  /* =========================================
     UNSAVED CHANGES
  ========================================= */

  const hasUnsavedChanges = useMemo(() => {
    const initialEndorse = ["verified", "resolved"].includes(
      report.status.toLowerCase(),
    );

    return (
      selectedStep !== initialStage ||
      findings !== parsedNotes.findings ||
      recommendedAction !== parsedNotes.recommendedAction ||
      followUpStatus !== parsedNotes.followUpStatus ||
      followUpNotes !== parsedNotes.followUpNotes ||
      endorseForResources !== initialEndorse
    );
  }, [
    selectedStep,
    initialStage,
    findings,
    parsedNotes.findings,
    recommendedAction,
    parsedNotes.recommendedAction,
    followUpStatus,
    parsedNotes.followUpStatus,
    followUpNotes,
    parsedNotes.followUpNotes,
    endorseForResources,
    report.status,
  ]);

  /* =========================================
     CHECKLIST PROGRESS
  ========================================= */

  const progressPct = Math.round(
    (selectedStep / EXPERT_FIELD_STEPS.length) * 100,
  );

  /* =========================================
     AUTOMATIC 10-DAY REVISIT DATE
  ========================================= */

  const handleAutoSet10Days = () => {
    const nextDate = addDaysToIsoDate(new Date().toISOString(), 10);

    setFollowUpScheduled(true);
    setRevisitDate(nextDate);
    setFollowUpStatus("Scheduled (+10 Days)");
  };

  /* =========================================
     SYNC VERIFICATION TO OCVAS
  ========================================= */

  const handleSyncToOcvas = async () => {
    setSaving(true);
    setFeedback(null);

    try {
      // Fresh-read guard: ensure OCVAS hasn't
      // unassigned, reassigned, or closed the report.

      const [{ data: liveReport }, { data: liveAssess }] = await Promise.all([
        supabase
          .from("incident_reports")
          .select("status, updated_at")
          .eq("id", report.id)
          .maybeSingle(),

        supabase
          .from("report_assessments")
          .select("assigned_expert_id, updated_at, expert_notes")
          .eq("report_id", report.id)
          .maybeSingle(),
      ]);

      const liveStatus = liveReport?.status?.toLowerCase() ?? "";

      if (["rejected", "resolved"].includes(liveStatus)) {
        await onRefresh();

        throw new Error(
          `OCVAS Office has already marked this report as ${liveStatus.toUpperCase()}. Queue refreshed.`,
        );
      }

      if (
        liveAssess &&
        liveAssess.assigned_expert_id !== report.assigned_expert_id
      ) {
        await onRefresh();

        throw new Error(
          "OCVAS Office reassigned or unassigned this report while you were editing. Queue refreshed.",
        );
      }

      const now = new Date().toISOString();

      const chosenStep =
        EXPERT_FIELD_STEPS.find(
          (s) => s.step === Math.max(2, Math.min(selectedStep, 4)),
        ) ?? EXPERT_FIELD_STEPS[1];

      const effectiveFollowUpStatus: FollowUpStatus = followUpScheduled
        ? followUpStatus === "Not Required"
          ? "Scheduled (+10 Days)"
          : followUpStatus
        : "Not Required";

      // Preserve the latest OCVAS metadata tags.

      const liveParsed = parseExpertNotes(
        liveAssess?.expert_notes ?? report.expert_notes,
        report.revisit_date,
      );

      const combinedNotes = serializeExpertNotes({
        findings,
        recommendedAction,
        followUpStatus: effectiveFollowUpStatus,

        followUpNotes: followUpScheduled ? followUpNotes : "",

        rejectionReason: liveParsed.rejectionReason,

        assignedAt: liveParsed.assignedAt || parsedNotes.assignedAt,

        unassignedNote: liveParsed.unassignedNote || parsedNotes.unassignedNote,

        findingsLoggedAt: findings.trim()
          ? parsedNotes.findingsLoggedAt || now
          : undefined,

        revisitCompletedAt:
          effectiveFollowUpStatus === "Follow-Up Completed"
            ? parsedNotes.revisitCompletedAt || now
            : undefined,

        endorsedAt:
          endorseForResources || chosenStep.statusKey === "verified"
            ? parsedNotes.endorsedAt || now
            : undefined,
      });

      await saveExpertFieldVerification(report.id, {
        status: chosenStep.statusKey as ReportTimelineStatus,

        expertNotes: combinedNotes,

        revisitDate: followUpScheduled ? revisitDate : null,

        endorseForResources,

        expectedUpdatedAt: report.updated_at,
      });

      await onRefresh();

      setFeedback({
        type: "success",
        message: `Synced verification & follow-up details for ${report.reference_code} to OCVAS.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",

        message:
          err instanceof Error
            ? err.message
            : "Failed to sync verification to OCVAS.",
      });
    } finally {
      setSaving(false);
    }
  };

  /* =========================================
     CHECKLIST WORKSPACE
  ========================================= */

  return (
    <div className="space-y-4">
      {/* =====================================
          SUCCESS / ERROR FEEDBACK
      ===================================== */}

      {feedback && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 rounded-[8px] border p-3 text-[12px] font-medium leading-relaxed ${
            feedback.type === "success"
              ? "border-[var(--expert-success-border)] bg-[var(--expert-success-bg)] text-[color:var(--expert-success)]"
              : "border-[var(--expert-danger-border)] bg-[var(--expert-danger-bg)] text-[color:var(--expert-danger)]"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2
              size={17}
              strokeWidth={1.8}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <CircleAlert
              size={17}
              strokeWidth={1.8}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />
          )}

          <span>{feedback.message}</span>
        </div>
      )}

      {/* =====================================
          5-STEP FIELD VERIFICATION CHECKLIST
      ===================================== */}

      <div className={sectionClass}>
        {/* CHECKLIST HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="font-display text-[13px] font-bold text-[color:var(--expert-text)]">
              5-Step Field Verification Checklist
            </h3>

            {(formattedAssignedAt || formattedSubmittedAt) && (
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[color:var(--expert-text-secondary)]">
                {formattedSubmittedAt && (
                  <span>Submitted: {formattedSubmittedAt}</span>
                )}

                {formattedAssignedAt && (
                  <span className="inline-flex items-center gap-1 font-medium">
                    <CalendarClock
                      size={12}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />

                    <span>Assigned: {formattedAssignedAt}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* PROGRESS LABEL */}

          <strong className="shrink-0 text-[12px] font-bold tabular-nums text-[color:var(--expert-success)]">
            {selectedStep}/{EXPERT_FIELD_STEPS.length} ({progressPct}%)
          </strong>
        </div>

        {/* PROGRESS BAR */}

        <div
          role="progressbar"
          aria-label="Field verification progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          className="h-2 w-full overflow-hidden rounded-full bg-[var(--expert-border)]"
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPct}%`,
              backgroundColor: "var(--expert-primary)",
            }}
          />
        </div>

        {/* ===================================
            CHECKLIST STEPS
        =================================== */}

        <div className="space-y-2">
          {EXPERT_FIELD_STEPS.map((stepItem) => {
            const checked = stepItem.step <= selectedStep;

            const isOfficeOnly = stepItem.owner === "office";

            const isCurrentStep = stepItem.step === selectedStep;

            let stepDateBadge = "";

            if (checked) {
              if (stepItem.step === 1 && formattedSubmittedAt) {
                stepDateBadge = formattedSubmittedAt;
              } else if (stepItem.step === 2 && formattedAssignedAt) {
                stepDateBadge = `Assigned: ${formattedAssignedAt}`;
              } else if (stepItem.step === 3 && formattedFindingsAt) {
                stepDateBadge = `Logged: ${formattedFindingsAt}`;
              } else if (stepItem.step === 4 && formattedEndorsedAt) {
                stepDateBadge = `Endorsed: ${formattedEndorsedAt}`;
              }
            }

            return (
              <button
                key={stepItem.statusKey}
                type="button"
                disabled={isOfficeOnly}
                aria-pressed={checked}
                onClick={() => {
                  if (isOfficeOnly) return;

                  if (selectedStep === stepItem.step) {
                    setSelectedStep(Math.max(2, stepItem.step - 1));
                  } else {
                    setSelectedStep(stepItem.step);
                  }
                }}
                className={`flex w-full items-start gap-2.5 rounded-[8px] border px-3 py-3 text-left transition-colors ${
                  isCurrentStep
                    ? "border-[var(--expert-card-selected-border)] bg-[var(--expert-card-selected-bg)] ring-1 ring-[var(--expert-card-selected-border)]"
                    : checked
                      ? "border-[var(--expert-success-border)] bg-[var(--expert-success-bg)]"
                      : "border-[var(--expert-border-strong)] bg-[var(--expert-surface)]"
                } ${
                  isOfficeOnly
                    ? "cursor-not-allowed"
                    : "cursor-pointer hover:border-[var(--expert-primary)]"
                }`}
                style={{
                  fontSize: "12px",
                  lineHeight: "18px",
                }}
              >
                {/* STEP CHECKBOX INDICATOR */}

                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border"
                  style={{
                    backgroundColor: checked
                      ? "#30755D"
                      : "var(--expert-surface)",

                    borderColor: checked
                      ? "#30755D"
                      : "var(--expert-border-strong)",

                    color: checked ? "#FFFFFF" : "var(--expert-text-secondary)",
                  }}
                >
                  {checked && <Check size={12} strokeWidth={2.8} />}
                </span>

                {/* STEP INFORMATION */}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    {/* STEP TITLE */}

                    <span
                      className={`text-[12px] font-semibold leading-snug ${
                        isCurrentStep
                          ? "text-[color:var(--expert-success)]"
                          : "text-[color:var(--expert-text)]"
                      }`}
                    >
                      {stepItem.title}
                    </span>

                    {/* STEP AUDIT TIMESTAMP */}

                    {stepDateBadge && (
                      <span
                        className="inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-[10px] font-medium leading-[16px]"
                        style={{
                          backgroundColor: "var(--expert-badge-neutral-bg)",

                          color: "var(--expert-badge-neutral-text)",
                        }}
                      >
                        {stepDateBadge}
                      </span>
                    )}
                  </div>

                  {/* STEP DESCRIPTION */}

                  <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--expert-text-secondary)]">
                    {stepItem.description}
                  </p>
                </div>

                {/* OFFICE-CONTROLLED STEP */}

                {isOfficeOnly && (
                  <span
                    title="Managed by OCVAS Office"
                    className="mt-0.5 shrink-0 text-[color:var(--expert-text-muted)]"
                  >
                    <Lock
                      size={12}
                      strokeWidth={1.8}
                      aria-label="Managed by OCVAS Office"
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =====================================
          ON-SITE VERIFICATION FINDINGS
      ===================================== */}

      <div>
        <label htmlFor="exp-findings" className={labelClass}>
          On-Site Verification Findings
        </label>

        <textarea
          id="exp-findings"
          rows={3}
          value={findings}
          onChange={(e) => setFindings(e.target.value)}
          placeholder="Document confirmed pest/disease diagnosis, affected crop area, and verified field severity..."
          className={`${fieldClass} min-h-[90px] resize-y`}
          style={fieldStyle}
        />
      </div>

      {/* =====================================
          RECOMMENDED PREVENTIVE / FIELD ACTION
      ===================================== */}

      <div>
        <label htmlFor="exp-action" className={labelClass}>
          Recommended Preventive / Field Action
        </label>

        <textarea
          id="exp-action"
          rows={2}
          value={recommendedAction}
          onChange={(e) => setRecommendedAction(e.target.value)}
          placeholder="Specify sanitation steps, cultural controls, or chemical/biological treatment guidance..."
          className={`${fieldClass} min-h-[72px] resize-y`}
          style={fieldStyle}
        />
      </div>

      {/* =====================================
          10-DAY FOLLOW-UP REVISIT
      ===================================== */}

      <div className={sectionClass}>
        {/* REVISIT SECTION HEADER */}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-[13px] font-bold text-[color:var(--expert-text)]">
              10-Day Follow-Up Revisit
            </h3>

            <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--expert-text-secondary)]">
              {followUpStatus === "Not Required" &&
                "No return visit needed for this farm report."}

              {followUpStatus === "Scheduled (+10 Days)" &&
                "Added to your Field Schedule for post-treatment inspection."}

              {followUpStatus === "Follow-Up Completed" &&
                "Revisit done — logged as completed on your Field Schedule."}
            </p>
          </div>

          {/* =================================
              FOLLOW-UP STATUS OPTIONS
          ================================= */}

          <div
            role="group"
            aria-label="10-day revisit status"
            className="flex max-w-full flex-wrap items-center gap-1 rounded-[8px] border border-[var(--expert-border)] bg-[var(--expert-surface)] p-1"
          >
            {FOLLOW_UP_OPTIONS.map((option) => {
              const active = followUpStatus === option.value;

              const isCompleted = option.value === "Follow-Up Completed";

              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setFollowUpStatus(option.value);

                    if (option.value === "Not Required") {
                      setFollowUpScheduled(false);
                    } else {
                      setFollowUpScheduled(true);

                      if (!revisitDate) {
                        setRevisitDate(
                          addDaysToIsoDate(new Date().toISOString(), 10),
                        );
                      }
                    }
                  }}
                  className="inline-flex min-h-[29px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-[6px] border px-2.5 py-1.5 font-semibold transition-colors"
                  style={{
                    fontSize: "11px",
                    lineHeight: "16px",

                    backgroundColor: active
                      ? isCompleted
                        ? "#30755D"
                        : "var(--expert-tab-active-bg)"
                      : "var(--expert-tab-inactive-bg)",

                    color: active
                      ? "#FFFFFF"
                      : "var(--expert-tab-inactive-text)",

                    borderColor: active
                      ? isCompleted
                        ? "#30755D"
                        : "var(--expert-tab-active-border)"
                      : "var(--expert-tab-inactive-border)",
                  }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ===================================
            REVISIT DETAILS
        =================================== */}

        {followUpStatus !== "Not Required" && (
          <div className="space-y-3 border-t border-[var(--expert-border)] pt-3">
            {/* REVISIT DATE */}

            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[180px] flex-1">
                <label
                  htmlFor="exp-revisit-date"
                  className={secondaryLabelClass}
                >
                  {followUpStatus === "Follow-Up Completed"
                    ? "Date Revisit Was Conducted"
                    : "Target Revisit Date"}
                </label>

                <input
                  id="exp-revisit-date"
                  type="date"
                  value={revisitDate}
                  onChange={(e) => setRevisitDate(e.target.value)}
                  className={fieldClass}
                  style={fieldStyle}
                />
              </div>

              {/* RESET TO +10 DAYS */}

              {followUpStatus === "Scheduled (+10 Days)" && (
                <button
                  type="button"
                  onClick={handleAutoSet10Days}
                  className={`${secondaryButtonClass} min-h-[40px]`}
                  style={{
                    fontSize: "11px",
                    lineHeight: "17px",
                  }}
                >
                  <CalendarClock
                    size={14}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />

                  <span>Reset to +10 Days</span>
                </button>
              )}
            </div>

            {/* REVISIT NOTES */}

            <div>
              <label
                htmlFor="exp-followup-notes"
                className={secondaryLabelClass}
              >
                {followUpStatus === "Follow-Up Completed"
                  ? "Revisit Findings & Crop Recovery Notes"
                  : "What to Check on Revisit (Optional)"}
              </label>

              <textarea
                id="exp-followup-notes"
                rows={2}
                value={followUpNotes}
                onChange={(e) => setFollowUpNotes(e.target.value)}
                placeholder={
                  followUpStatus === "Follow-Up Completed"
                    ? "Document crop recovery, pest reduction, and whether treatment succeeded..."
                    : "e.g., Check new leaf growth and confirm pest population dropped..."
                }
                className={`${fieldClass} resize-y`}
                style={fieldStyle}
              />
            </div>
          </div>
        )}
      </div>

      {/* =====================================
          RESOURCE ENDORSEMENT
      ===================================== */}

      <div
        className={`rounded-[10px] border p-3.5 transition-colors ${
          endorseForResources
            ? "border-[var(--expert-card-selected-border)] bg-[var(--expert-card-selected-bg)]"
            : "border-[var(--expert-border-strong)] bg-[var(--expert-surface-subtle)]"
        }`}
      >
        <label className="flex cursor-pointer items-start gap-2.5 text-[12px] font-semibold leading-relaxed text-[color:var(--expert-text)]">
          <input
            type="checkbox"
            checked={endorseForResources}
            onChange={(e) => setEndorseForResources(e.target.checked)}
            className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer"
            style={{
              accentColor: "#30755D",
            }}
          />

          <span>
            Endorse farmer for OCVAS government resource allocation (
            {report.requested_action})
          </span>
        </label>
      </div>

      {/* =====================================
          WORKSPACE ACTION FOOTER
      ===================================== */}

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--expert-border)] pt-4">
        {/* UNSAVED CHANGES INDICATOR */}

        {hasUnsavedChanges && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold"
            style={{
              backgroundColor: "var(--expert-badge-warning-bg)",

              color: "var(--expert-badge-warning-text)",
            }}
          >
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-current"
            />
            Unsaved changes
          </span>
        )}

        {/* SYNC VERIFICATION BUTTON */}

        <button
          type="button"
          disabled={saving}
          onClick={handleSyncToOcvas}
          className="inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-2 rounded-[8px] border border-transparent bg-[#30755D] px-4 py-2.5 font-semibold text-white transition-colors hover:bg-[#28634F] disabled:cursor-not-allowed disabled:opacity-50"
          style={{
            fontSize: "12px",
            lineHeight: "18px",
          }}
        >
          {saving ? (
            <Loader2
              size={15}
              strokeWidth={2}
              className="animate-spin"
              aria-hidden="true"
            />
          ) : (
            <CheckCircle2 size={15} strokeWidth={1.8} aria-hidden="true" />
          )}

          <span>Sync Verification to OCVAS</span>
        </button>
      </div>
    </div>
  );
}
