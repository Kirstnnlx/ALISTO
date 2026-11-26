import { useState } from "react";
import { Loader2, CalendarClock, CheckCircle2 } from "lucide-react";
import {
  EXPERT_WORKFLOW_STEPS,
  type ReportTimelineStatus,
} from "../../../lib/services/office";
import {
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

interface ExpertChecklistTabProps {
  report: ExpertAssignedCase;
  onRefresh: () => Promise<void>;
}

export default function ExpertChecklistTab({
  report,
  onRefresh,
}: ExpertChecklistTabProps) {
  const initialStage = getCaseStageIndex(report.status);
  const parsedNotes = parseExpertNotes(report.expert_notes);

  const [selectedStep, setSelectedStep] = useState<number>(initialStage);
  const [findings, setFindings] = useState<string>(parsedNotes.findings);
  const [recommendedAction, setRecommendedAction] = useState<string>(
    parsedNotes.recommendedAction
  );
  const [followUpScheduled, setFollowUpScheduled] = useState<boolean>(
    Boolean(report.revisit_date)
  );
  const [revisitDate, setRevisitDate] = useState<string>(
    report.revisit_date || addDaysToIsoDate(new Date().toISOString(), 10)
  );
  const [followUpStatus, setFollowUpStatus] = useState<FollowUpStatus>(
    report.revisit_date ? "Scheduled (+10 Days)" : "Not Required"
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

  const progressPct = Math.round(
    (selectedStep / EXPERT_WORKFLOW_STEPS.length) * 100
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
      const chosenStep =
        EXPERT_WORKFLOW_STEPS.find(
          (s) => s.step === Math.min(selectedStep, 4)
        ) ?? EXPERT_WORKFLOW_STEPS[1];

      const combinedNotes = serializeExpertNotes({
        findings,
        recommendedAction,
        followUpNotes: followUpScheduled ? followUpNotes : "",
      });

      await saveExpertFieldVerification(report.id, {
        status: chosenStep.statusKey as ReportTimelineStatus,
        expertNotes: combinedNotes,
        revisitDate: followUpScheduled ? revisitDate : null,
        endorseForResources,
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

      {/* 5-Step Field Verification Checklist (Synced with EXPERT_WORKFLOW_STEPS) */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4">
        <div className="flex items-center justify-between text-xs">
          <strong className="text-alisto-primary">
            5-Step Field Verification Checklist
          </strong>
          <strong className="text-alisto-green">
            {selectedStep}/{EXPERT_WORKFLOW_STEPS.length} ({progressPct}%)
          </strong>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full border border-alisto-surface-border bg-white">
          <div
            className="h-full bg-alisto-leaf transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="space-y-2">
          {EXPERT_WORKFLOW_STEPS.map((stepItem) => {
            const checked = stepItem.step <= selectedStep;
            const isOfficeOnly = stepItem.statusKey === "resolved";
            return (
              <button
                key={stepItem.statusKey}
                type="button"
                disabled={isOfficeOnly}
                onClick={() => !isOfficeOnly && setSelectedStep(stepItem.step)}
                className={`flex w-full items-start gap-2.5 rounded-xl border border-alisto-surface-border bg-white px-3 py-2.5 text-left transition ${
                  isOfficeOnly
                    ? "cursor-not-allowed opacity-60"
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
                <div className="text-xs leading-snug">
                  <div
                    className={`font-semibold ${
                      checked
                        ? "text-alisto-text line-through opacity-75"
                        : "text-alisto-text"
                    }`}
                  >
                    {stepItem.step}. {stepItem.title}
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
          <label className="flex cursor-pointer items-center gap-2 font-bold text-alisto-text">
            <input
              type="checkbox"
              checked={followUpScheduled}
              onChange={(e) => {
                const next = e.target.checked;
                setFollowUpScheduled(next);
                setFollowUpStatus(
                  next ? "Scheduled (+10 Days)" : "Not Required"
                );
              }}
              className="h-4 w-4 accent-alisto-leaf"
            />
            <span>Schedule 10-Day Follow-Up Revisit</span>
          </label>

          <button
            type="button"
            onClick={handleAutoSet10Days}
            className="inline-flex items-center gap-1 rounded-xl border border-alisto-surface-border bg-white px-2.5 py-1 text-[11px] font-semibold text-alisto-primary hover:bg-alisto-pill-bg"
          >
            <CalendarClock size={12} />
            <span>Auto-Set +10 Days</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="exp-revisit-date"
              className="mb-1 block text-[11px] font-semibold text-alisto-muted"
            >
              Revisit Date
            </label>
            <input
              id="exp-revisit-date"
              type="date"
              disabled={!followUpScheduled}
              value={revisitDate}
              onChange={(e) => setRevisitDate(e.target.value)}
              className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text disabled:opacity-50"
            />
          </div>

          <div>
            <label
              htmlFor="exp-followup-status"
              className="mb-1 block text-[11px] font-semibold text-alisto-muted"
            >
              Follow-Up Status
            </label>
            <select
              id="exp-followup-status"
              disabled={!followUpScheduled}
              value={followUpStatus}
              onChange={(e) =>
                setFollowUpStatus(e.target.value as FollowUpStatus)
              }
              className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text disabled:opacity-50"
            >
              <option value="Not Required">Not Required</option>
              <option value="Scheduled (+10 Days)">Scheduled (+10 Days)</option>
              <option value="Follow-Up Completed">Follow-Up Completed</option>
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="exp-followup-notes"
            className="mb-1 block text-[11px] font-semibold text-alisto-muted"
          >
            10-Day Revisit Observations &amp; Crop Recovery Notes
          </label>
          <textarea
            id="exp-followup-notes"
            rows={2}
            disabled={!followUpScheduled}
            value={followUpNotes}
            onChange={(e) => setFollowUpNotes(e.target.value)}
            placeholder="Record post-treatment crop recovery, pest reduction, or further action needed on revisit..."
            className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text focus:border-alisto-primary focus:outline-none disabled:opacity-50"
          />
        </div>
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

      <div className="flex justify-end">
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
          <span>Save &amp; Sync to OCVAS</span>
        </button>
      </div>
    </div>
  );
}