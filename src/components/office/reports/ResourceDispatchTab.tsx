import { useState } from "react";
import { Printer, CheckCircle2, Loader2, X } from "lucide-react";
import {
  dispatchReportResource,
  type OfficeReportItem,
} from "../../../lib/services/office";
import {
  formatAuditDateTime,
  formatAuditDateOnly,
  buildReportAuditTrail,
} from "../../../lib/services/office/officeHelpers";
import { parseExpertNotes } from "../../../lib/services/expert/expertHelpers";
import type { ExpertWithCaseload } from "../FieldExpertsList";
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

  const [approvedResource, setApprovedResource] = useState<string>(
    savedDispatch?.approved_resource || DEFAULT_RESOURCE
  );
  const [fulfillmentMethod, setFulfillmentMethod] = useState<string>(
    savedDispatch?.fulfillment_method || FULFILLMENT_METHODS[0]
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
  const activeFeedback = feedback?.reportId === report.id ? feedback : null;
  const parsedNotes = parseExpertNotes(report.expert_notes);

  const handleDispatchResource = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await dispatchReportResource(report.id, {
        approvedResource,
        fulfillmentMethod,
        releaseDate,
        officerId,
      });
      await onRefresh();
      setFeedback({
        reportId: report.id,
        type: "success",
        message: `Approved resources and marked ${report.reference_code} as Resolved.`,
      });
    } catch (err) {
      setFeedback({
        reportId: report.id,
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to approve and dispatch resources.",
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
        detail: `Approved & released ${approvedResource} (${fulfillmentMethod}, release ${formattedReleaseDate}).`,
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

        <div className="space-y-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
          <div className="font-bold text-alisto-primary">
            Government Resource Allocation &amp; Release
          </div>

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

          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
            <button
              type="button"
              disabled={saving}
              onClick={handleDispatchResource}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-alisto-leaf px-3.5 py-2.5 text-xs font-semibold text-white hover:bg-alisto-green disabled:opacity-50"
            >
              {saving ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <CheckCircle2 size={13} />
              )}
              <span>Approve &amp; Mark Resolved</span>
            </button>

            <button
              type="button"
              onClick={() => setVoucherOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-alisto-terracotta-dark px-3.5 py-2.5 text-xs font-semibold text-alisto-cream hover:opacity-90"
            >
              <Printer size={13} />
              <span>Open Printable Incident &amp; Resource PDF</span>
            </button>
          </div>
        </div>

        {/* Audit & Fulfillment History (Farmer + OCVAS Office + Field Expert) */}
        <div className="space-y-2.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-alisto-primary">
              Audit &amp; Fulfillment History
            </span>
            <span className="text-[11px] font-medium text-alisto-muted">
              {auditEntries.length}{" "}
              {auditEntries.length === 1 ? "record" : "records"}
            </span>
          </div>

          <div className="space-y-2">
            {auditEntries.map((entry) => (
              <div
                key={entry.id}
                className="rounded-xl border border-alisto-surface-border bg-white p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        entry.actorRole === "Field Expert"
                          ? "bg-emerald-100 text-emerald-800"
                          : entry.actorRole === "OCVAS Office"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-alisto-pill-bg text-alisto-muted"
                      }`}
                    >
                      {entry.actorRole}
                    </span>
                    <strong className="font-semibold text-alisto-primary">
                      {entry.title}
                    </strong>
                  </div>
                  {entry.timestamp && (
                    <span className="text-[11px] text-alisto-muted">
                      {entry.timestamp}
                    </span>
                  )}
                </div>

                <p className="mt-1 whitespace-pre-line text-[11.5px] leading-relaxed text-alisto-text">
                  {entry.detail}
                </p>

                <div className="mt-1 text-[10.5px] text-alisto-muted">
                  By: {entry.actorName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Printable Incident & Resource Summary PDF Modal */}
      {voucherOpen && (
        <>
          <style>{`
            @media print {
              body * {
                visibility: hidden !important;
              }
              #ocvas-voucher-print-area,
              #ocvas-voucher-print-area * {
                visibility: visible !important;
              }
              #ocvas-voucher-print-area {
                position: fixed !important;
                inset: 0 !important;
                width: 100% !important;
                background: #ffffff !important;
                color: #1c1917 !important;
                padding: 28px !important;
                z-index: 9999 !important;
              }
            }
          `}</style>

          <div
            onClick={() => setVoucherOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white text-stone-900 shadow-2xl"
            >
              <div className="flex items-center justify-between bg-alisto-primary px-5 py-3.5 text-alisto-cream">
                <span className="font-display text-xs font-bold">
                  OCVAS Incident, Damage &amp; Resource Summary PDF
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-alisto-cream px-3 py-1.5 text-xs font-bold text-alisto-plum hover:opacity-90"
                  >
                    <Printer size={13} />
                    <span>Print / Save PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setVoucherOpen(false)}
                    aria-label="Close voucher preview"
                    className="rounded-lg bg-white/15 p-1.5 text-white hover:bg-white/25"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>

              <div
                id="ocvas-voucher-print-area"
                className="max-h-[82vh] space-y-4 overflow-y-auto p-6 text-xs"
              >
                <div className="flex items-start justify-between border-b-2 border-stone-800 pb-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                      Republic of the Philippines • City Government of Batangas
                    </p>
                    <h2 className="mt-0.5 font-display text-base font-extrabold text-stone-900">
                      Office of the City Veterinary and Agricultural Services
                      (OCVAS)
                    </h2>
                    <p className="text-[11px] text-stone-600">
                      ALIS&apos;TO Official Incident Damage Summary &amp;
                      Resource Release Voucher
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-stone-900">
                      {report.reference_code}
                    </p>
                    <p className="text-[11px] text-stone-500">
                      Submitted: {submittedDateTime}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 rounded-xl border border-stone-200 bg-stone-50 p-3.5 sm:grid-cols-2">
                  <div>
                    <span className="block text-[11px] text-stone-500">
                      Farmer Beneficiary
                    </span>
                    <strong className="text-stone-900">
                      {report.farmer_name}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-stone-500">
                      Barangay &amp; GPS
                    </span>
                    <strong className="text-stone-900">
                      Brgy. {report.barangay} ({coordsText})
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-stone-500">
                      Affected Crop(s)
                    </span>
                    <strong className="capitalize text-stone-900">
                      {report.crop_type}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-stone-500">
                      Severity &amp; Category
                    </span>
                    <strong className="text-stone-900">
                      {report.ai_severity} — {report.category}
                    </strong>
                  </div>
                </div>

                <div className="space-y-1.5 rounded-xl border border-stone-200 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Verified Field Findings &amp; Recommended Action
                  </p>
                  <p className="text-stone-900">
                    <strong>Findings:</strong>{" "}
                    {parsedNotes.findings ||
                      "Validated on-site by OCVAS Field Verification Unit."}
                  </p>
                  <p className="text-stone-700">
                    <strong>Recommended Action:</strong>{" "}
                    {parsedNotes.recommendedAction ||
                      "Standard crop protection and sanitation protocol."}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    <strong>10-Day Follow-Up Revisit:</strong>{" "}
                    {report.revisit_date
                      ? formatAuditDateOnly(report.revisit_date)
                      : "Not Required"}
                  </p>
                </div>

                <div className="space-y-1 rounded-xl border border-stone-200 p-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Approved Government Resource Allocation
                  </p>
                  <p className="font-display text-sm font-bold text-alisto-green">
                    {approvedResource}
                  </p>
                  <p className="text-[11px] text-stone-600">
                    Fulfillment: <strong>{fulfillmentMethod}</strong> • Release
                    Date: <strong>{formattedReleaseDate}</strong>
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-6 pt-6 text-[11px] text-stone-600">
                  <div className="border-t border-stone-500 pt-1">
                    <strong className="text-stone-900">
                      {assignedExpertObj?.full_name ?? "OCVAS Field Verifier"}
                    </strong>
                    <br />
                    Field Verification Officer
                  </div>
                  <div className="border-t border-stone-500 pt-1">
                    <strong className="text-stone-900">{officerName}</strong>
                    <br />
                    OCVAS Supervising Agriculturist
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}