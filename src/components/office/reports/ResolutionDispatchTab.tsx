import { useState } from "react";
import { createPortal } from "react-dom";
import {
  Printer,
  CheckCircle2,
  Loader2,
  X,
  Ban,
  PackageCheck,
  MessageSquareCheck,
  History,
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

/* =========================================
   SHARED OFFICE STYLING
========================================= */

const cardClass =
  "overflow-hidden rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] text-xs";

const headerClass =
  "flex flex-wrap items-center justify-between gap-2 border-b border-[var(--office-border-strong)] px-3.5 py-3";

const headerBackground =
  "color-mix(in srgb, var(--office-surface) 88%, var(--office-text) 12%)";

const sectionTitleClass =
  "flex items-center gap-2 text-[12px] font-bold text-[color:var(--office-text)]";

const labelClass =
  "mb-1.5 block text-[11px] font-semibold text-[color:var(--office-text)]";

const inputClass =
  "min-w-0 w-full rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-2 text-xs text-[color:var(--office-text)] focus:border-[var(--office-primary)] focus:outline-none";

const modeButtonClass =
  "flex cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2.5 text-left text-xs transition-colors";

const selectedModeClass =
  "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-text)]";

const unselectedModeClass =
  "border-[var(--office-border-strong)] bg-[var(--office-surface)] text-[color:var(--office-text-secondary)] hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)]";

const resolveButtonClass =
  "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#30755D] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#28634F] disabled:cursor-not-allowed disabled:opacity-50";

const printButtonClass =
  "inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#A54B43] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8F4039]";

/* =========================================
   AUDIT ROLE COLORS
========================================= */

function getActorBadgeClass(role: string) {
  switch (role.toLowerCase().trim()) {
    case "farmer":
      return "bg-[#DDE4EB] text-[#40566C]";

    case "ocvas office":
      return "bg-[#FBE2B4] text-[#805315]";

    case "field expert":
      return "bg-[#CDE8D8] text-[#24634B]";

    default:
      return "bg-[#E4E7EB] text-[#475569]";
  }
}

/* =========================================
   RESOLUTION & RESOURCE DISPATCH
========================================= */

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

  const [resolutionMode, setResolutionMode] = useState<
    "resources" | "advisory"
  >(isAdvisoryByDefault ? "advisory" : "resources");

  const [approvedResource, setApprovedResource] = useState<string>(
    savedDispatch?.approved_resource &&
      savedDispatch.approved_resource !== NO_RESOURCE_LABEL
      ? savedDispatch.approved_resource
      : DEFAULT_RESOURCE,
  );

  const [fulfillmentMethod, setFulfillmentMethod] = useState<string>(
    savedDispatch?.fulfillment_method &&
      savedDispatch.fulfillment_method !== "Field / Digital Advisory"
      ? savedDispatch.fulfillment_method
      : FULFILLMENT_METHODS[0],
  );

  const [releaseDate, setReleaseDate] = useState<string>(
    savedDispatch?.release_date || new Date().toISOString().slice(0, 10),
  );

  const [voucherOpen, setVoucherOpen] = useState(false);

  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState<{
    reportId: string;
    type: "success" | "error";
    message: string;
  } | null>(null);

  const assignedExpertObj = experts.find(
    (e) => e.id === report.assigned_expert_id,
  );

  const isRejected = report.status.toLowerCase() === "rejected";

  const isResolved = report.status.toLowerCase() === "resolved";

  const activeFeedback = feedback?.reportId === report.id ? feedback : null;

  const parsedNotes = parseExpertNotes(
    report.expert_notes,
    report.revisit_date,
  );

  const effectiveResource =
    resolutionMode === "advisory" ? NO_RESOURCE_LABEL : approvedResource;

  const effectiveMethod =
    resolutionMode === "advisory"
      ? "Field / Digital Advisory"
      : fulfillmentMethod;

  /* =========================================
     RESOLVE REPORT
  ========================================= */

  const handleResolveReport = async () => {
    if (isRejected) return;

    setSaving(true);
    setFeedback(null);

    try {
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
      const message =
        err instanceof Error ? err.message : "Failed to resolve report.";

      if (message === REPORT_CONFLICT_MESSAGE) {
        await onRefresh();
      }

      setFeedback({
        reportId: report.id,
        type: "error",
        message,
      });
    } finally {
      setSaving(false);
    }
  };

  /* =========================================
     PRINT VOUCHER
  ========================================= */

  const handlePrintVoucher = () => {
    document.body.dataset.voucherPrint = "true";

    const cleanup = () => {
      delete document.body.dataset.voucherPrint;

      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);

    window.print();
  };

  const submittedDateTime = formatAuditDateTime(report.created_at);

  const formattedReleaseDate = formatAuditDateOnly(releaseDate);

  /* =========================================
     AUDIT TRAIL
  ========================================= */

  const auditEntries = buildReportAuditTrail(
    report,
    assignedExpertObj?.full_name,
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

  /* =========================================
     PRINTABLE VOUCHER SHEET
  ========================================= */

  const voucherSheet = (
    <>
      {/* OFFICIAL PRINTABLE HEADER */}

      <header className="border-b-2 border-zinc-950 pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
              REPUBLIC OF THE PHILIPPINES • CITY GOVERNMENT OF BATANGAS
            </p>

            <h1 className="mt-0.5 text-[18px] font-bold leading-tight tracking-tight text-zinc-950">
              Office of the City Veterinary and Agricultural Services (OCVAS)
            </h1>

            <p className="mt-0.5 text-xs text-zinc-600">
              ALIS&apos;TO Official Incident Verification &amp; Assistance
              Voucher
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="font-mono text-xs font-extrabold uppercase tracking-wide text-zinc-950">
              {report.reference_code}
            </p>

            <p className="mt-0.5 text-[10px] text-zinc-500">
              Generated: {submittedDateTime}
            </p>

            <p className="mt-0.5 text-[11px] font-semibold text-zinc-800">
              Severity: {report.ai_severity} • Status:{" "}
              {isResolved ? "Resolved" : report.status}
            </p>
          </div>
        </div>
      </header>

      {/* FARMER & INCIDENT SUMMARY */}

      <div className="mt-4 grid grid-cols-2 gap-3.5 rounded-md border border-zinc-300 bg-zinc-50 p-4">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            Farmer Beneficiary
          </span>

          <strong className="mt-0.5 block text-xs text-zinc-900">
            {report.farmer_name}
          </strong>
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            Farm Location &amp; GPS
          </span>

          <strong className="mt-0.5 block text-xs text-zinc-900">
            Brgy. {report.barangay} ({coordsText})
          </strong>
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            Affected Crop &amp; Category
          </span>

          <strong className="mt-0.5 block text-xs text-zinc-900">
            {report.crop_type} — {report.category}
          </strong>
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            Date Submitted / Severity
          </span>

          <strong className="mt-0.5 block text-xs text-zinc-900">
            {submittedDateTime} ({report.ai_severity})
          </strong>
        </div>
      </div>

      {/* FIELD INSPECTION FINDINGS */}

      <div className="mt-3.5 space-y-2 rounded-md border border-zinc-300 bg-white p-4">
        <div className="font-bold text-zinc-900">
          Field Specialist Verification Summary (
          {assignedExpertObj?.full_name ?? "OCVAS Field Unit"})
        </div>

        <p className="leading-relaxed text-zinc-800">
          <strong>On-Site Findings:</strong>{" "}
          {parsedNotes.findings || "No on-site inspection findings recorded."}
        </p>

        {parsedNotes.recommendedAction && (
          <p className="leading-relaxed text-zinc-800">
            <strong>Recommended Action:</strong> {parsedNotes.recommendedAction}
          </p>
        )}

        {report.revisit_date && (
          <p className="text-zinc-800">
            <strong>10-Day Follow-Up Revisit:</strong>{" "}
            {formatAuditDateOnly(report.revisit_date)} (
            {parsedNotes.followUpStatus})
          </p>
        )}
      </div>

      {/* ASSISTANCE & CLOSURE BLOCK */}

      <div className="mt-3.5 grid grid-cols-2 gap-3.5 rounded-md border border-zinc-300 bg-zinc-50 p-4">
        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            {isResolved
              ? "Approved Disposition / Resource"
              : "Proposed Disposition / Resource"}
          </span>

          <strong className="mt-0.5 block text-xs text-zinc-900">
            {effectiveResource}
          </strong>
        </div>

        <div>
          <span className="block text-[10px] font-bold uppercase tracking-wider text-zinc-600">
            Fulfillment Method &amp; Release Date
          </span>

          <strong className="mt-0.5 block text-xs text-zinc-900">
            {effectiveMethod} • {formattedReleaseDate}
          </strong>
        </div>
      </div>

      {/* SIGNATORIES */}

      <div className="mt-12 grid grid-cols-3 gap-6 pt-4 text-center text-[11px]">
        <div>
          <div className="border-t border-zinc-900 pt-1.5 font-bold uppercase text-zinc-900">
            {report.farmer_name}
          </div>

          <div className="text-zinc-600">Farmer / Recipient</div>
        </div>

        <div>
          <div className="border-t border-zinc-900 pt-1.5 font-bold uppercase text-zinc-900">
            {assignedExpertObj?.full_name ?? "OCVAS Field Verifier"}
          </div>

          <div className="text-zinc-600">Inspecting Field Specialist</div>
        </div>

        <div>
          <div className="border-t border-zinc-900 pt-1.5 font-bold uppercase text-zinc-900">
            {officerName}
          </div>

          <div className="text-zinc-600">Approving OCVAS Officer</div>
        </div>
      </div>
    </>
  );

  return (
    <>
      <div className="space-y-3.5 text-[color:var(--office-text)]">
        {/* =========================================
            ACTION FEEDBACK
        ========================================= */}

        {activeFeedback && (
          <div
            role="alert"
            className={`rounded-md border p-3 text-xs font-medium ${
              activeFeedback.type === "success"
                ? "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]"
                : "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]"
            }`}
          >
            {activeFeedback.message}
          </div>
        )}

        {/* =========================================
            REJECTED REPORT NOTICE
        ========================================= */}

        {isRejected ? (
          <div className="space-y-1.5 rounded-[10px] border border-[var(--office-danger)] bg-[var(--office-danger-bg)] p-3.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[color:var(--office-danger)]">
              <Ban size={15} />

              <span>Report Rejected — Closed Without Resolution</span>
            </div>

            <p className="leading-relaxed text-[color:var(--office-text)]">
              {parsedNotes.rejectionReason ||
                "This report was closed by OCVAS Office without agricultural input allocation."}
            </p>
          </div>
        ) : (
          <section className={cardClass}>
            {/* =====================================
                CASE CLOSURE HEADER
            ===================================== */}

            <div
              className={headerClass}
              style={{
                backgroundColor: headerBackground,
              }}
            >
              <div className={sectionTitleClass}>
                <PackageCheck
                  size={16}
                  strokeWidth={1.8}
                  className="shrink-0"
                />

                <span>Case Closure &amp; Resource Allocation</span>
              </div>

              {isResolved && (
                <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--office-success)] bg-[var(--office-success-bg)] px-2 py-0.5 text-[11px] font-semibold text-[color:var(--office-success)]">
                  <CheckCircle2 size={12} />
                  Resolved
                </span>
              )}
            </div>

            {/* CASE CLOSURE CONTENT */}

            <div className="space-y-3 p-3.5">
              {/* ===================================
                  RESOLUTION MODE SELECTOR
              =================================== */}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {/* ALLOCATE GOVERNMENT INPUTS */}

                <button
                  type="button"
                  aria-pressed={resolutionMode === "resources"}
                  onClick={() => setResolutionMode("resources")}
                  className={`${modeButtonClass} ${
                    resolutionMode === "resources"
                      ? selectedModeClass
                      : unselectedModeClass
                  }`}
                >
                  <PackageCheck
                    size={17}
                    strokeWidth={1.8}
                    className={`shrink-0 ${
                      resolutionMode === "resources"
                        ? "text-[color:var(--office-success)]"
                        : "text-[color:var(--office-text-secondary)]"
                    }`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      Allocate Government Inputs
                    </div>

                    <div className="mt-0.5 text-[10.5px] font-normal leading-snug text-[color:var(--office-text-secondary)]">
                      Seeds, fertilizers, biologics, or equipment
                    </div>
                  </div>

                  {resolutionMode === "resources" && (
                    <CheckCircle2
                      size={14}
                      strokeWidth={2}
                      className="shrink-0 text-[color:var(--office-success)]"
                    />
                  )}
                </button>

                {/* ADVISORY / INSPECTION ONLY */}

                <button
                  type="button"
                  aria-pressed={resolutionMode === "advisory"}
                  onClick={() => setResolutionMode("advisory")}
                  className={`${modeButtonClass} ${
                    resolutionMode === "advisory"
                      ? selectedModeClass
                      : unselectedModeClass
                  }`}
                >
                  <MessageSquareCheck
                    size={17}
                    strokeWidth={1.8}
                    className={`shrink-0 ${
                      resolutionMode === "advisory"
                        ? "text-[color:var(--office-success)]"
                        : "text-[color:var(--office-text-secondary)]"
                    }`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">
                      Advisory / Inspection Only
                    </div>

                    <div className="mt-0.5 text-[10.5px] font-normal leading-snug text-[color:var(--office-text-secondary)]">
                      No physical inputs needed to close case
                    </div>
                  </div>

                  {resolutionMode === "advisory" && (
                    <CheckCircle2
                      size={14}
                      strokeWidth={2}
                      className="shrink-0 text-[color:var(--office-success)]"
                    />
                  )}
                </button>
              </div>

              {/* ===================================
                  PHYSICAL RESOURCE ALLOCATION
              =================================== */}

              {resolutionMode === "resources" ? (
                <>
                  {/* APPROVED RESOURCE */}

                  <div>
                    <label htmlFor="drawer-resource" className={labelClass}>
                      Approved Government Resource Allocation
                    </label>

                    <select
                      id="drawer-resource"
                      value={approvedResource}
                      onChange={(e) => setApprovedResource(e.target.value)}
                      className={inputClass}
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

                  {/* FULFILLMENT METHOD & RELEASE DATE */}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="drawer-method" className={labelClass}>
                        Fulfillment Method
                      </label>

                      <select
                        id="drawer-method"
                        value={fulfillmentMethod}
                        onChange={(e) => setFulfillmentMethod(e.target.value)}
                        className={inputClass}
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
                        className={labelClass}
                      >
                        Release Date
                      </label>

                      <input
                        id="drawer-release-date"
                        type="date"
                        value={releaseDate}
                        onChange={(e) => setReleaseDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              ) : (
                /* =================================
                   ADVISORY / INSPECTION CLOSURE
                ================================= */

                <div className="grid grid-cols-1 gap-3 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] p-3 sm:grid-cols-12">
                  <div className="sm:col-span-7">
                    <div className="font-semibold text-[color:var(--office-text)]">
                      Technical Advisory &amp; Inspection Closure
                    </div>

                    <p className="mt-1 text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                      Marks this report as resolved without logging a physical
                      supply release.
                    </p>
                  </div>

                  <div className="sm:col-span-5">
                    <label htmlFor="drawer-closure-date" className={labelClass}>
                      Closure Date
                    </label>

                    <input
                      id="drawer-closure-date"
                      type="date"
                      value={releaseDate}
                      onChange={(e) => setReleaseDate(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* ===================================
                  RESOLUTION & PRINT ACTIONS
              =================================== */}

              <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                {/* RESOLVE REPORT */}

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleResolveReport}
                  className={resolveButtonClass}
                >
                  {saving ? (
                    <Loader2 size={14} className="shrink-0 animate-spin" />
                  ) : (
                    <CheckCircle2
                      size={14}
                      strokeWidth={1.8}
                      className="shrink-0"
                    />
                  )}

                  <span>
                    {isResolved
                      ? "Update Closure Details"
                      : resolutionMode === "advisory"
                        ? "Close Case & Mark Resolved"
                        : "Dispatch Resources & Mark Resolved"}
                  </span>
                </button>

                {/* PRINTABLE INCIDENT SUMMARY */}

                <button
                  type="button"
                  onClick={() => setVoucherOpen(true)}
                  className={printButtonClass}
                >
                  <Printer size={14} strokeWidth={1.8} className="shrink-0" />

                  <span>Open Printable Incident Summary PDF</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* =========================================
            AUDIT & FULFILLMENT HISTORY
        ========================================= */}

        <section className={cardClass}>
          {/* AUDIT SECTION HEADER */}

          <div
            className={headerClass}
            style={{
              backgroundColor: headerBackground,
            }}
          >
            <div className={sectionTitleClass}>
              <History size={16} strokeWidth={1.8} className="shrink-0" />

              <span>Audit &amp; Fulfillment History</span>
            </div>

            <span className="text-[11px] font-medium text-[color:var(--office-text-secondary)]">
              {auditEntries.length} logged event
              {auditEntries.length === 1 ? "" : "s"}
            </span>
          </div>

          {/* AUDIT EVENT LIST */}

          <div className="space-y-2.5 p-3.5">
            {auditEntries.map((entry) => {
              const badgeColor = getActorBadgeClass(entry.actorRole);

              return (
                <div
                  key={entry.id}
                  className="rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3"
                >
                  {/* EVENT ROLE, TITLE & TIMESTAMP */}

                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                    <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                      {/* ROLE PILL — NO OUTLINE */}

                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badgeColor}`}
                      >
                        {entry.actorRole}
                      </span>

                      {/* EVENT TITLE */}

                      <strong className="text-[12px] font-semibold text-[color:var(--office-text)]">
                        {entry.title}
                      </strong>
                    </div>

                    {/* TIMESTAMP */}

                    {entry.timestamp && (
                      <span className="shrink-0 font-mono text-[10px] text-[color:var(--office-text-secondary)]">
                        {entry.timestamp}
                      </span>
                    )}
                  </div>

                  {/* EVENT DESCRIPTION */}

                  <p className="mt-1.5 whitespace-pre-wrap break-words text-xs leading-relaxed text-[color:var(--office-text)]">
                    {entry.detail}
                  </p>

                  {/* RECORDED BY */}

                  <div className="mt-1.5 text-[10.5px] text-[color:var(--office-text-secondary)]">
                    Recorded by:{" "}
                    <strong className="font-semibold text-[color:var(--office-text)]">
                      {entry.actorName}
                    </strong>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* =========================================
          PRINTABLE VOUCHER MODAL & PRINT PORTAL
      ========================================= */}

      {voucherOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* ON-SCREEN PRINT PREVIEW */}

            <div
              className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 print:hidden"
              role="dialog"
              aria-modal="true"
              aria-labelledby="voucher-preview-title"
            >
              <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-[10px] border border-zinc-300 bg-white text-xs text-zinc-900 shadow-2xl">
                {/* PRINT PREVIEW HEADER */}

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-zinc-300 bg-zinc-100 px-4 py-3">
                  <strong
                    id="voucher-preview-title"
                    className="text-[12px] font-bold text-zinc-900"
                  >
                    OCVAS Incident Summary &amp; Resource Release Voucher
                  </strong>

                  <div className="flex shrink-0 items-center gap-2">
                    {/* PRINT / SAVE PDF */}

                    <button
                      type="button"
                      onClick={handlePrintVoucher}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-md bg-[#A54B43] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#8F4039]"
                    >
                      <Printer size={13} />

                      <span>Print / Save PDF</span>
                    </button>

                    {/* CLOSE PREVIEW */}

                    <button
                      type="button"
                      onClick={() => setVoucherOpen(false)}
                      aria-label="Close printable voucher"
                      title="Close preview"
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-700 transition-colors hover:border-[#A54B43] hover:text-[#A54B43]"
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>

                {/* PRINT DOCUMENT CONTENT */}

                <div className="min-h-0 flex-1 overflow-y-auto bg-white p-5 sm:p-6">
                  {voucherSheet}
                </div>
              </div>
            </div>

            {/* ISOLATED PRINT SHEET */}

            <div
              id="alisto-voucher-print-portal"
              className="hidden bg-white p-2 text-xs text-zinc-900"
            >
              {voucherSheet}
            </div>
          </>,
          document.body,
        )}
    </>
  );
}