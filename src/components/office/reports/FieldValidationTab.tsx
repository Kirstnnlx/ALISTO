import type { OfficeReportItem } from "../../../lib/services/office";
import type { ExpertWithCaseload } from "../FieldExpertsList";

interface FieldValidationTabProps {
  report: OfficeReportItem;
  experts: ExpertWithCaseload[];
}

export default function FieldValidationTab({
  report,
  experts,
}: FieldValidationTabProps) {
  const assignedExpertObj = experts.find(
    (e) => e.id === report.assigned_expert_id
  );

  const hasExpert = Boolean(report.assigned_expert_id);
  const hasNotes = Boolean(report.expert_notes?.trim());
  const isResolved = ["verified", "resolved", "approved"].includes(
    report.status.toLowerCase()
  );

  const validationSteps = [
    {
      label: "Coordinate farm visit schedule with registered farmer",
      done: hasExpert,
    },
    {
      label: "Verify reported field condition & symptom severity on-site",
      done: hasNotes || isResolved,
    },
    {
      label: "Document field validation findings & observations",
      done: hasNotes,
    },
    {
      label: "Validate eligibility for requested government resources",
      done: isResolved,
    },
    {
      label:
        "Submit field validation, preventive action & endorsement to OCVAS",
      done: isResolved,
    },
  ];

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

        <div className="space-y-2 pt-1">
          {validationSteps.map((step, idx) => (
            <div
              key={step.label}
              className={`flex items-center gap-2 text-xs ${
                step.done ? "text-alisto-text" : "text-alisto-muted"
              }`}
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded text-[10px] font-extrabold ${
                  step.done
                    ? "bg-alisto-leaf text-white"
                    : "border border-alisto-surface-border bg-white"
                }`}
              >
                {step.done ? "✓" : ""}
              </span>
              <span>
                {idx + 1}. {step.label}
              </span>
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
            {report.expert_notes ||
              "Awaiting on-site validation notes from assigned Field Verifier."}
          </p>
        </div>

        <div>
          <span className="block text-[11px] font-bold text-alisto-muted">
            Recommended Preventive / Field Action
          </span>
          <p className="mt-1 rounded-xl border border-alisto-surface-border bg-white p-3 leading-relaxed text-alisto-text">
            {report.expert_notes
              ? "Follow field specialist sanitation and crop protection guidance recorded during on-site inspection."
              : "Pending specialist field recommendation."}
          </p>
        </div>
      </div>

      {/* 10-Day Follow-Up Revisit Schedule (Read-Only) */}
      <div className="space-y-1.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <div className="flex items-center justify-between">
          <strong className="text-alisto-primary">
            10-Day Follow-Up Revisit Schedule
          </strong>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              report.revisit_date
                ? "bg-sky-100 text-sky-800"
                : "bg-alisto-pill-bg text-alisto-muted"
            }`}
          >
            {report.revisit_date ? "Scheduled (+10 Days)" : "Not Required"}
          </span>
        </div>
        <p className="text-alisto-muted">
          {report.revisit_date ? (
            <>
              Revisit Date: <strong>{report.revisit_date}</strong> — Scheduled
              by Field Expert for post-inspection follow-up.
            </>
          ) : (
            "No 10-day follow-up revisit scheduled by Field Expert."
          )}
        </p>
      </div>
    </div>
  );
}