import { useState } from "react";
import { supabase } from "../../../lib/supabase";
import { parseExpertNotes } from "../../../lib/services/expert";
import {
  OFFICE_WORKFLOW_STEPS,
  type ReportTimelineStatus,
} from "../../../lib/services/office/officeHelpers";
import type { OfficeReportItem } from "../../../lib/services/office/types";
import type { ExpertWithCaseload } from "../FieldExpertsList";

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
  onRefresh,
}: FieldValidationTabProps) {
  const [resolving, setResolving] = useState(false);
  const [resolveError, setResolveError] = useState<string | null>(null);
  const parsedNotes = parseExpertNotes(report.expert_notes, report.revisit_date);
  const assignedExpertObj = experts.find(
    (e) => e.id === report.assigned_expert_id
  );

  const normalizedStatus = report.status.toLowerCase() as ReportTimelineStatus;
  const currentStage =
    STATUS_STAGE_ORDER[normalizedStatus] ??
    (report.assigned_expert_id ? 2 : 1);

  const isResolved = ["verified", "resolved"].includes(normalizedStatus);
  const isRevisitCompleted =
    parsedNotes.followUpStatus === "Follow-Up Completed";
  const hasRevisit =
    Boolean(report.revisit_date) ||
    parsedNotes.followUpStatus !== "Not Required";

  const validationSteps = OFFICE_WORKFLOW_STEPS.map((item) => ({
    ...item,
    done:
      item.step <= currentStage ||
      (item.step === 2 && Boolean(report.assigned_expert_id)) ||
      (item.step === 3 && Boolean(report.expert_notes?.trim())),
  }));

  const completedSteps = validationSteps.filter((s) => s.done).length;
  const progressPct = Math.round(
    (completedSteps / validationSteps.length) * 100
  );

  return (
    <div className="space-y-4">
      {/* 5-Step Field Verification Checklist */}
      <div className="space-y-2.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4">
        <div className="flex items-center justify-between text-xs">
          <strong className="text-alisto-primary">
            5-Step Field Verification Checklist (
            {assignedExpertObj?.full_name ?? "Unassigned"})
          </strong>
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
              <div className="leading-snug">
                <div className={step.done ? "font-semibold" : "font-medium"}>
                  {step.step}. {step.title}
                </div>
                <p className="mt-0.5 text-[11px] text-alisto-muted">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expert Validation Summary (Read-Only, No Hectares) */}
      <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex items-center justify-between">
          <strong className="text-alisto-primary">
            Expert Validation Summary
          </strong>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              isResolved
                ? "bg-green-100 text-green-800"
                : "bg-alisto-pill-bg text-alisto-muted"
            }`}
          >
            {isResolved
              ? "Endorsed for Resources ✓"
              : "Awaiting Expert Endorsement"}
          </span>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-alisto-muted">
            On-Site Verification Findings
          </span>
          <p className="mt-1 rounded-xl border border-alisto-surface-border bg-white p-3 leading-relaxed text-alisto-text">
            {parsedNotes.findings ||
              report.expert_notes ||
              "Awaiting on-site validation notes from assigned Field Verifier."}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-alisto-muted">
            Recommended Preventive / Field Action
          </span>
          <p className="mt-1 rounded-xl border border-alisto-surface-border bg-white p-3 leading-relaxed text-alisto-text">
            {parsedNotes.recommendedAction ||
              "Pending specialist field recommendation."}
          </p>
        </div>
      </div>

      {/* 10-Day Follow-Up Revisit Schedule & Findings (Read-Only) */}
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
              Revisit Date: <strong>{report.revisit_date ?? "Pending date"}</strong> —{" "}
              {isRevisitCompleted
                ? "Follow-up inspection completed by Field Expert."
                : "Scheduled by Field Expert for post-inspection follow-up."}
            </>
          ) : (
            "No 10-day follow-up revisit scheduled by Field Expert."
          )}
        </p>

        {parsedNotes.followUpNotes && (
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

      {normalizedStatus !== "resolved" && (
        <div className="space-y-2 pt-1">
          {resolveError && (
            <p className="text-xs font-medium text-alisto-danger">
              {resolveError}
            </p>
          )}
          <button
            type="button"
            disabled={resolving}
            onClick={async () => {
              setResolving(true);
              setResolveError(null);
              const { error } = await supabase
                .from("incident_reports")
                .update({ status: "resolved" })
                .eq("id", report.id);
              setResolving(false);
              if (error) {
                setResolveError(error.message);
                return;
              }
              await onRefresh?.();
            }}
            className="w-full rounded-xl bg-alisto-leaf px-4 py-2.5 text-xs font-bold text-white transition hover:bg-alisto-green disabled:opacity-50"
          >
            {resolving ? "Marking as Resolved..." : "Mark as Resolved"}
          </button>
        </div>
      )}
    </div>
  );
}