import { useState, useMemo } from "react";
import { Loader2, CalendarClock, CheckCircle2 } from "lucide-react";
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

export default function ExpertChecklistTab({
  report,
  onRefresh,
}: ExpertChecklistTabProps) {
  const initialStage = Math.max(2, getCaseStageIndex(report.status));
  const parsedNotes = parseExpertNotes(
    report.expert_notes,
    report.revisit_date
  );

  const [selectedStep, setSelectedStep] = useState<number>(initialStage);
  const [findings, setFindings] = useState<string>(parsedNotes.findings);
  const [recommendedAction, setRecommendedAction] = useState<string>(
    parsedNotes.recommendedAction
  );
  const [followUpScheduled, setFollowUpScheduled] = useState<boolean>(
    Boolean(report.revisit_date) ||
      parsedNotes.followUpStatus !== "Not Required"
  );
  const [revisitDate, setRevisitDate] = useState<string>(
    report.revisit_date || addDaysToIsoDate(new Date().toISOString(), 10)
  );
  const [followUpStatus, setFollowUpStatus] = useState<FollowUpStatus>(
    parsedNotes.followUpStatus
  );
  const [followUpNotes, setFollowUpNotes] = useState<string>(
    parsedNotes.followUpNotes
  );
  const [endorseForResources, setEndorseForResources] = useState<boolean>(
    ["verified", "resolved"].includes(report.status.toLowerCase())
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const formattedSubmittedAt = formatAuditDateTime(report.created_at);
  const formattedAssignedAt = formatAuditDateTime(parsedNotes.assignedAt);
  const formattedFindingsAt = formatAuditDateTime(parsedNotes.findingsLoggedAt);
  const formattedEndorsedAt = formatAuditDateTime(parsedNotes.endorsedAt);

  const hasUnsavedChanges = useMemo(() => {
    const initialEndorse = ["verified", "resolved"].includes(
      report.status.toLowerCase()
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

  const progressPct = Math.round(
    (selectedStep / EXPERT_FIELD_STEPS.length) * 100
  );

  const handleAutoSet10Days = () => {
    const nextDate = addDaysToIsoDate(new Date().toISOString(), 10);
    setFollowUpScheduled(true);
    setRevisitDate(nextDate);
    setFollowUpStatus("Scheduled (+10 Days)");
  };

  const handleSyncToOcvas = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      // Fresh-Read Guard: ensure OCVAS hasn't unassigned, reassigned, or closed this report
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
          `OCVAS Office has already marked this report as ${liveStatus.toUpperCase()}. Queue refreshed.`
        );
      }

      if (
        liveAssess &&
        liveAssess.assigned_expert_id !== report.assigned_expert_id
      ) {
        await onRefresh();
        throw new Error(
          "OCVAS Office reassigned or unassigned this report while you were editing. Queue refreshed."
        );
      }

      const now = new Date().toISOString();
      const chosenStep =
        EXPERT_FIELD_STEPS.find(
          (s) => s.step === Math.max(2, Math.min(selectedStep, 4))
        ) ?? EXPERT_FIELD_STEPS[1];

      const effectiveFollowUpStatus: FollowUpStatus = followUpScheduled
        ? followUpStatus === "Not Required"
          ? "Scheduled (+10 Days)"
          : followUpStatus
        : "Not Required";

      // Preserve any latest OCVAS metadata tags from liveAssess
      const liveParsed = parseExpertNotes(
        liveAssess?.expert_notes ?? report.expert_notes,
        report.revisit_date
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

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          role="alert"
          className={`rounded-xl border p-3 text-xs font-medium ${
            feedback.type === "success"
              ? "border-alisto-leaf/30 bg-alisto-leaf/10 text-alisto-leaf"
              : "border-alisto-danger/30 bg-alisto-danger/10 text-alisto-danger"
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* 5-Step Field Verification Checklist */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div>
            <strong className="text-alisto-primary">
              5-Step Field Verification Checklist
            </strong>
            {(formattedAssignedAt || formattedSubmittedAt) && (
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-alisto-muted">
                {formattedSubmittedAt && (
                  <span>Submitted: {formattedSubmittedAt}</span>
                )}
                {formattedAssignedAt && (
                  <span className="inline-flex items-center gap-1 font-medium text-alisto-primary">
                    <CalendarClock size={11} />
                    <span>Assigned: {formattedAssignedAt}</span>
                  </span>
                )}
              </div>
            )}
          </div>
          <strong className="text-alisto-green">
            {selectedStep}/{EXPERT_FIELD_STEPS.length} ({progressPct}%)
          </strong>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full border border-alisto-surface-border bg-white">
          <div
            className="h-full bg-alisto-leaf transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-2">
          {EXPERT_FIELD_STEPS.map((stepItem) => {
            const checked = stepItem.step <= selectedStep;
            const isOfficeOnly = stepItem.owner === "office";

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
                onClick={() => {
                  if (isOfficeOnly) return;
                  if (selectedStep === stepItem.step) {
                    setSelectedStep(Math.max(2, stepItem.step - 1));
                  } else {
                    setSelectedStep(stepItem.step);
                  }
                }}
                className={`flex w-full items-start gap-2.5 rounded-xl border border-alisto-surface-border bg-white px-3 py-2.5 text-left transition ${
                  isOfficeOnly
                    ? "cursor-not-allowed opacity-75"
                    : "hover:border-alisto-primary/40"
                }`}
              >
                <span
                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded text-[11px] font-extrabold ${
                    checked
                      ? "bg-alisto-leaf text-white"
                      : "border border-alisto-surface-border bg-white"
                  }`}
                >
                  {checked ? "✓" : ""}
                </span>
                <div className="min-w-0 flex-1 text-xs leading-snug">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`font-semibold ${
                        checked
                          ? "text-alisto-text line-through opacity-75"
                          : "text-alisto-text"
                      }`}
                    >
                      {stepItem.title}
                    </span>
                    {stepDateBadge && (
                      <span className="rounded-full border border-alisto-surface-border bg-alisto-bubble-bg px-2 py-0.5 text-[10.5px] font-medium text-alisto-muted">
                        {stepDateBadge}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-alisto-muted">
                    {stepItem.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* On-Site Verification Findings */}
      <div>
        <label
          htmlFor="exp-findings"
          className="mb-1.5 block text-xs font-semibold text-alisto-text"
        >
          On-Site Verification Findings
        </label>
        <textarea
          id="exp-findings"
          rows={3}
          value={findings}
          onChange={(e) => setFindings(e.target.value)}
          placeholder="Document confirmed pest/disease diagnosis, affected crop area, and verified field severity..."
          className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg px-3 py-2.5 text-xs text-alisto-text focus:border-alisto-terracotta focus:bg-white focus:outline-none"
        />
      </div>

      {/* Recommended Preventive / Field Action */}
      <div>
        <label
          htmlFor="exp-action"
          className="mb-1.5 block text-xs font-semibold text-alisto-text"
        >
          Recommended Preventive / Field Action
        </label>
        <textarea
          id="exp-action"
          rows={2}
          value={recommendedAction}
          onChange={(e) => setRecommendedAction(e.target.value)}
          placeholder="Specify sanitation steps, cultural controls, or chemical/biological treatment guidance..."
          className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg px-3 py-2.5 text-xs text-alisto-text focus:border-alisto-terracotta focus:bg-white focus:outline-none"
        />
      </div>

      {/* 10-Day Follow-Up Revisit Schedule */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="font-bold text-alisto-text">
              10-Day Follow-Up Revisit
            </div>
            <p className="text-[11px] text-alisto-muted">
              {followUpStatus === "Not Required" &&
                "No return visit needed for this farm report."}
              {followUpStatus === "Scheduled (+10 Days)" &&
                "Added to your Field Schedule for post-treatment inspection."}
              {followUpStatus === "Follow-Up Completed" &&
                "Revisit done — logged as completed on your Field Schedule."}
            </p>
          </div>

          <div
            role="group"
            aria-label="10-day revisit status"
            className="inline-flex rounded-xl border border-alisto-surface-border bg-white p-1"
          >
            {(
              [
                { value: "Not Required", label: "No Revisit" },
                { value: "Scheduled (+10 Days)", label: "Scheduled (+10d)" },
                { value: "Follow-Up Completed", label: "Completed" },
              ] as const
            ).map((option) => {
              const active = followUpStatus === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setFollowUpStatus(option.value);
                    if (option.value === "Not Required") {
                      setFollowUpScheduled(false);
                    } else {
                      setFollowUpScheduled(true);
                      if (!revisitDate) {
                        setRevisitDate(
                          addDaysToIsoDate(new Date().toISOString(), 10)
                        );
                      }
                    }
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                    active
                      ? option.value === "Follow-Up Completed"
                        ? "bg-alisto-leaf text-white"
                        : "bg-alisto-primary text-alisto-cream"
                      : "text-alisto-muted hover:text-alisto-text"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {followUpStatus !== "Not Required" && (
          <div className="space-y-3 border-t border-alisto-surface-border/70 pt-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-45 flex-1">
                <label
                  htmlFor="exp-revisit-date"
                  className="mb-1 block text-[11px] font-semibold text-alisto-muted"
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
                  className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text"
                />
              </div>

              {followUpStatus === "Scheduled (+10 Days)" && (
                <button
                  type="button"
                  onClick={handleAutoSet10Days}
                  className="inline-flex h-8.5 items-center gap-1 rounded-xl border border-alisto-surface-border bg-white px-3 text-[11px] font-semibold text-alisto-primary hover:bg-alisto-pill-bg"
                >
                  <CalendarClock size={12} />
                  <span>Reset to +10 Days</span>
                </button>
              )}
            </div>

            <div>
              <label
                htmlFor="exp-followup-notes"
                className="mb-1 block text-[11px] font-semibold text-alisto-muted"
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
                className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text focus:border-alisto-primary focus:outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Resource Endorsement Checkbox */}
      <div className="rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-3.5 text-xs">
        <label className="flex cursor-pointer items-center gap-2.5 font-bold text-alisto-text">
          <input
            type="checkbox"
            checked={endorseForResources}
            onChange={(e) => setEndorseForResources(e.target.checked)}
            className="h-4 w-4 accent-alisto-leaf"
          />
          <span>
            Endorse farmer for OCVAS government resource allocation (
            {report.requested_action})
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {hasUnsavedChanges && (
          <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
            Unsaved changes
          </span>
        )}
        <button
          type="button"
          disabled={saving}
          onClick={handleSyncToOcvas}
          className="inline-flex items-center gap-1.5 rounded-xl bg-alisto-primary px-4 py-2.5 text-xs font-semibold text-alisto-cream hover:bg-alisto-plum disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={13} className="animate-spin" />
          ) : (
            <CheckCircle2 size={13} />
          )}
          <span>Sync Verification to OCVAS</span>
        </button>
      </div>
    </div>
  );
}