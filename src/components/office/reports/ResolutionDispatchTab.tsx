import { useState } from "react";
import {
  Printer,
  CheckCircle2,
  Loader2,
  X,
  Ban,
  PackageCheck,
  MessageSquareCheck,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import {
  dispatchReportResource,
  type OfficeReportItem,
} from "../../../lib/services/office";
import { REPORT_CONFLICT_MESSAGE } from "../../../lib/services/office/officeActions";
import {
  formatAuditDateTime,
  formatAuditDateOnly,
  buildReportAuditTrail,
} from "../../../lib/services/office/officeHelpers";
import { parseExpertNotes } from "../../../lib/services/expert";
import type { ExpertWithCaseload } from "../dashboard/FieldExpertsList";
import {
  RESOURCE_GROUPS,
  DEFAULT_RESOURCE,
  FULFILLMENT_METHODS,
} from "../../../data/resources";

interface ResourceDispatchTabProps {
  report: OfficeReportItem;
  experts: ExpertWithCaseload[];
  officerId?: string;
  officerName?: string;
  onRefresh: () => Promise<void>;
}

const NO_RESOURCE_LABEL =
  "No Physical Inputs Required (Advisory / Inspection Only)";

export default function ResourceDispatchTab({
  report,
  experts,
  officerId,
  officerName = "OCVAS Supervising Agriculturist",
  onRefresh,
}: ResourceDispatchTabProps) {
  const savedDispatch =
    report.endorsed_resources &&
    !Array.isArray(report.endorsed_resources) &&
    typeof report.endorsed_resources === "object"
      ? report.endorsed_resources
      : null;

  const isAdvisoryByDefault =
    savedDispatch?.approved_resource === NO_RESOURCE_LABEL;

  const [resolutionMode, setResolutionMode] = useState<"resources" | "advisory">(
    isAdvisoryByDefault ? "advisory" : "resources"
  );
  const [approvedResource, setApprovedResource] = useState<string>(
    savedDispatch?.approved_resource &&
      savedDispatch.approved_resource !== NO_RESOURCE_LABEL
      ? savedDispatch.approved_resource
      : DEFAULT_RESOURCE
  );
  const [fulfillmentMethod, setFulfillmentMethod] = useState<string>(
    savedDispatch?.fulfillment_method &&
      savedDispatch.fulfillment_method !== "Field / Digital Advisory"
      ? savedDispatch.fulfillment_method
      : FULFILLMENT_METHODS[0]
  );
  const [releaseDate, setReleaseDate] = useState<string>(
    savedDispatch?.release_date || new Date().toISOString().slice(0, 10)
  );

  const [voucherOpen, setVoucherOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    reportId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);

  const assignedExpertObj = experts.find(
    (e) => e.id === report.assigned_expert_id
  );
  const isRejected = report.status.toLowerCase() === "rejected";
  const isResolved = report.status.toLowerCase() === "resolved";
  const activeFeedback = feedback?.reportId === report.id ? feedback : null;
  const parsedNotes = parseExpertNotes(report.expert_notes, report.revisit_date);

  const effectiveResource =
    resolutionMode === "advisory" ? NO_RESOURCE_LABEL : approvedResource;
  const effectiveMethod =
    resolutionMode === "advisory"
      ? "Field / Digital Advisory"
      : fulfillmentMethod;

  const handleResolveReport = async () => {
    if (isRejected) return;
    setSaving(true);
    setFeedback(null);
    try {
      // Fresh-Read Guard: block overwrite if another staff member updated status or assessment
      const [{ data: liveReport }, { data: liveAssess }] = await Promise.all([
        supabase
          .from("incident_reports")
          .select("status, updated_at")
          .eq("id", report.id)
          .maybeSingle(),
        supabase
          .from("report_assessments")
          .select("updated_at")
          .eq("report_id", report.id)
          .maybeSingle(),
      ]);

      const reportVersionChanged =
        Boolean(report.updated_at) &&
        Boolean(liveReport?.updated_at) &&
        liveReport?.updated_at !== report.updated_at;

      const statusChanged =
        liveReport?.status &&
        liveReport.status.toLowerCase() !== report.status.toLowerCase();

      const assessmentChanged =
        Boolean(report.assessment_updated_at) &&
        Boolean(liveAssess?.updated_at) &&
        liveAssess?.updated_at !== report.assessment_updated_at;

      if (reportVersionChanged || statusChanged || assessmentChanged) {
        await onRefresh();
        throw new Error(REPORT_CONFLICT_MESSAGE);
      }

      await dispatchReportResource(report.id, {
        approvedResource: effectiveResource,
        fulfillmentMethod: effectiveMethod,
        releaseDate,
        officerId,
        expectedUpdatedAt: report.updated_at,
      });
      await onRefresh();
      setFeedback({
        reportId: report.id,
        type: "success",
        message:
          resolutionMode === "advisory"
            ? `Closed ${report.reference_code} as Resolved (Advisory / Inspection Only).`
            : `Allocated ${approvedResource} and marked ${report.reference_code} as Resolved.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error ? err.message : "Failed to resolve report.",
      });
    } finally {
      setSaving(false);
    }
  };

  const submittedDateTime = formatAuditDateTime(report.created_at);
  const formattedReleaseDate = formatAuditDateOnly(releaseDate);

  const auditEntries = buildReportAuditTrail(
    report,
    assignedExpertObj?.full_name
  ).map((entry) => {
    if (entry.id === "ocvas-resolved") {
      return {
        ...entry,
        actorName: officerName,
        detail:
          resolutionMode === "advisory"
            ? `Closed with technical advisory / field inspection only on ${formattedReleaseDate} (no physical inputs required).`
            : `Allocated & released ${approvedResource} (${fulfillmentMethod}, release ${formattedReleaseDate}).`,
      };
    }
    if (
      entry.actorRole === "OCVAS Office" &&
      entry.actorName === "OCVAS Desk Officer"
    ) {
      return {
        ...entry,
        actorName: officerName,
      };
    }
    return entry;
  });

  const coordsText =
    report.latitude && report.longitude
      ? `${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E`
      : "GPS Not Tagged";

  return (
    <>
      <div className="space-y-4">
        {activeFeedback && (
          <div
            role="alert"
            className={`rounded-xl border p-3 text-xs font-medium ${
              activeFeedback.type === "success"
                ? "border-alisto-leaf/30 bg-alisto-leaf/10 text-alisto-leaf"
                : "border-alisto-danger/30 bg-alisto-danger/10 text-alisto-danger"
            }`}
          >
            {activeFeedback.message}
          </div>
        )}

        {isRejected ? (
          <div className="space-y-1.5 rounded-2xl border border-alisto-danger/25 bg-alisto-danger/5 p-4 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-alisto-danger">
              <Ban size={14} />
              <span>Report Rejected — Closed Without Resolution</span>
            </div>
            <p className="leading-relaxed text-alisto-text">
              {parsedNotes.rejectionReason ||
                "This report was closed by OCVAS Office without agricultural input allocation."}
            </p>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-alisto-primary">
                Case Closure &amp; Resource Allocation
              </span>
              {isResolved && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10.5px] font-bold text-emerald-800">
                  Resolved
                </span>
              )}
            </div>

            {/* Two-mode selector: Physical Inputs vs Advisory/Inspection Only */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setResolutionMode("resources")}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  resolutionMode === "resources"
                    ? "border-alisto-leaf bg-alisto-leaf/10 text-alisto-primary"
                    : "border-alisto-surface-border bg-white text-alisto-muted hover:text-alisto-text"
                }`}
              >
                <PackageCheck size={15} className="shrink-0" />
                <div>
                  <div>Allocate Government Inputs</div>
                  <div className="text-[10.5px] font-normal opacity-80">
                    Seeds, fertilizers, biologics, or equipment
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setResolutionMode("advisory")}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                  resolutionMode === "advisory"
                    ? "border-alisto-leaf bg-alisto-leaf/10 text-alisto-primary"
                    : "border-alisto-surface-border bg-white text-alisto-muted hover:text-alisto-text"
                }`}
              >
                <MessageSquareCheck size={15} className="shrink-0" />
                <div>
                  <div>Advisory / Inspection Only</div>
                  <div className="text-[10.5px] font-normal opacity-80">
                    No physical inputs needed to close case
                  </div>
                </div>
              </button>
            </div>

            {resolutionMode === "resources" ? (
              <>
                <div>
                  <label
                    htmlFor="drawer-resource"
                    className="mb-1.5 block font-semibold text-alisto-text"
                  >
                    Approved Government Resource Allocation
                  </label>
                  <select
                    id="drawer-resource"
                    value={approvedResource}
                    onChange={(e) => setApprovedResource(e.target.value)}
                    className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text focus:border-alisto-terracotta focus:outline-none"
                  >
                    {RESOURCE_GROUPS.map((group) => (
                      <optgroup key={group.id} label={group.label}>
                        {group.items.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="drawer-method"
                      className="mb-1.5 block font-semibold text-alisto-text"
                    >
                      Fulfillment Method
                    </label>
                    <select
                      id="drawer-method"
                      value={fulfillmentMethod}
                      onChange={(e) => setFulfillmentMethod(e.target.value)}
                      className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text focus:border-alisto-terracotta focus:outline-none"
                    >
                      {FULFILLMENT_METHODS.map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="drawer-release-date"
                      className="mb-1.5 block font-semibold text-alisto-text"
                    >
                      Release Date
                    </label>
                    <input
                      id="drawer-release-date"
                      type="date"
                      value={releaseDate}
                      onChange={(e) => setReleaseDate(e.target.value)}
                      className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs text-alisto-text focus:border-alisto-terracotta focus:outline-none"
                    />
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 gap-3 rounded-xl border border-alisto-surface-border bg-white p-3 sm:grid-cols-12">
                <div className="sm:col-span-7">
                  <div className="font-semibold text-alisto-primary">
                    Technical Advisory &amp; Inspection Closure
                  </div>
                  <p className="mt-0.5 text-[11px] text-alisto-muted">
                    Marks this report as resolved without logging a physical
                    supply release.
                  </p>
                </div>
                <div className="sm:col-span-5">
                  <label
                    htmlFor="drawer-closure-date"
                    className="mb-1 block text-[11px] font-semibold text-alisto-text"
                  >
                    Closure Date
                  </label>
                  <input
                    id="drawer-closure-date"
                    type="date"
                    value={releaseDate}
                    onChange={(e) => setReleaseDate(e.target.value)}
                    className="w-full rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 text-xs text-alisto-text focus:border-alisto-terracotta focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleResolveReport}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-alisto-leaf px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-alisto-green disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={13} />
                )}
                <span>
                  {isResolved
                    ? "Update Closure Details"
                    : resolutionMode === "advisory"
                      ? "Close Case & Mark Resolved"
                      : "Dispatch Resources & Mark Resolved"}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setVoucherOpen(true)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-alisto-terracotta-dark px-3.5 py-2.5 text-xs font-semibold text-alisto-cream hover:opacity-90"
              >
                <Printer size={13} />
                <span>Open Printable Incident Summary PDF</span>
              </button>
            </div>
          </div>
        )}

        {/* Audit & Fulfillment History */}
        <div className="space-y-2.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-alisto-primary">
              Audit &amp; Fulfillment History
            </span>
            <span className="text-[11px] text-alisto-muted">
              {auditEntries.length} logged event
              {auditEntries.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="space-y-2">
            {auditEntries.map((entry) => {
              const badgeColor =
                entry.tone === "success"
                  ? "bg-emerald-100 text-emerald-800"
                  : entry.tone === "danger"
                    ? "bg-rose-100 text-rose-800"
                    : entry.tone === "info"
                      ? "bg-sky-100 text-sky-800"
                      : "bg-stone-200 text-stone-700";

              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-alisto-surface-border bg-white p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeColor}`}
                      >
                        {entry.actorRole}
                      </span>
                      <strong className="text-alisto-text">{entry.title}</strong>
                    </div>
                    {entry.timestamp && (
                      <span className="font-mono text-[10.5px] text-alisto-muted">
                        {entry.timestamp}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 leading-relaxed text-alisto-text/85">
                    {entry.detail}
                  </p>
                  <div className="mt-1 text-[10.5px] text-alisto-muted">
                    Recorded by: <strong>{entry.actorName}</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Printable Incident Summary & Voucher Modal */}
      {voucherOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:bg-white print:p-0">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-alisto-surface-border bg-white p-6 text-xs text-alisto-text shadow-xl print:max-h-none print:max-w-none print:border-0 print:shadow-none">
            <div className="mb-4 flex items-center justify-between border-b border-alisto-surface-border pb-3 print:hidden">
              <strong className="text-sm text-alisto-primary">
                OCVAS Incident Summary &amp; Resource Release Voucher
              </strong>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-alisto-primary px-3.5 py-1.5 text-xs font-semibold text-alisto-cream hover:bg-alisto-plum"
                >
                  <Printer size={13} />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVoucherOpen(false)}
                  aria-label="Close printable voucher"
                  className="rounded-xl border border-alisto-surface-border p-1.5 text-alisto-muted hover:text-alisto-text"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Official Printable Header */}
            <div className="border-b-2 border-alisto-primary pb-3 text-center">
              <div className="text-[11px] font-bold uppercase tracking-wider text-alisto-muted">
                City Government of Batangas • Office of the City Veterinary &amp;
                Agricultural Services (OCVAS)
              </div>
              <h2 className="mt-1 text-base font-extrabold text-alisto-primary">
                OFFICIAL INCIDENT VERIFICATION &amp; ASSISTANCE VOUCHER
              </h2>
              <div className="mt-1 font-mono text-xs font-bold text-alisto-terracotta-dark">
                Reference No.: {report.reference_code}
              </div>
            </div>

            {/* Farmer & Incident Summary */}
            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-3.5">
              <div>
                <span className="block text-[10.5px] text-alisto-muted">
                  Farmer Name
                </span>
                <strong>{report.farmer_name}</strong>
              </div>
              <div>
                <span className="block text-[10.5px] text-alisto-muted">
                  Farm Location &amp; GPS
                </span>
                <strong>
                  Brgy. {report.barangay} ({coordsText})
                </strong>
              </div>
              <div>
                <span className="block text-[10.5px] text-alisto-muted">
                  Affected Crop &amp; Category
                </span>
                <strong>
                  {report.crop_type} — {report.category}
                </strong>
              </div>
              <div>
                <span className="block text-[10.5px] text-alisto-muted">
                  Date Submitted / Official Severity
                </span>
                <strong>
                  {submittedDateTime} ({report.ai_severity})
                </strong>
              </div>
            </div>

            {/* Field Inspection Findings */}
            <div className="mt-3 space-y-2 rounded-xl border border-alisto-surface-border p-3.5">
              <div className="font-bold text-alisto-primary">
                Field Specialist Verification Summary (
                {assignedExpertObj?.full_name ?? "OCVAS Field Unit"})
              </div>
              <p className="leading-relaxed">
                <strong>On-Site Findings:</strong>{" "}
                {parsedNotes.findings ||
                  "Verified crop condition per field inspection."}
              </p>
              {parsedNotes.recommendedAction && (
                <p className="leading-relaxed">
                  <strong>Recommended Action:</strong>{" "}
                  {parsedNotes.recommendedAction}
                </p>
              )}
              {report.revisit_date && (
                <p>
                  <strong>10-Day Follow-Up Revisit:</strong>{" "}
                  {formatAuditDateOnly(report.revisit_date)} (
                  {parsedNotes.followUpStatus})
                </p>
              )}
            </div>

            {/* Assistance & Closure Block */}
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-xl border border-alisto-leaf/40 bg-alisto-leaf/5 p-3.5">
              <div>
                <span className="block text-[10.5px] text-alisto-muted">
                  Approved Disposition / Resource
                </span>
                <strong className="text-alisto-primary">
                  {effectiveResource}
                </strong>
              </div>
              <div>
                <span className="block text-[10.5px] text-alisto-muted">
                  Fulfillment Method &amp; Release Date
                </span>
                <strong>
                  {effectiveMethod} • {formattedReleaseDate}
                </strong>
              </div>
            </div>

            {/* Signatories */}
            <div className="mt-8 grid grid-cols-3 gap-4 pt-4 text-center text-[11px]">
              <div>
                <div className="border-t border-alisto-text pt-1 font-bold">
                  {report.farmer_name}
                </div>
                <div className="text-alisto-muted">Farmer / Recipient</div>
              </div>
              <div>
                <div className="border-t border-alisto-text pt-1 font-bold">
                  {assignedExpertObj?.full_name ?? "OCVAS Field Verifier"}
                </div>
                <div className="text-alisto-muted">
                  Inspecting Field Specialist
                </div>
              </div>
              <div>
                <div className="border-t border-alisto-text pt-1 font-bold">
                  {officerName}
                </div>
                <div className="text-alisto-muted">
                  Approving OCVAS Officer
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}