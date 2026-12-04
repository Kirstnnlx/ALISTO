import { Cpu, Camera, ImageOff, ExternalLink } from "lucide-react";

import type { ExpertAssignedCase } from "../../../lib/services/expert";

interface ExpertFarmerReportTabProps {
  report: ExpertAssignedCase;
}

/* =========================================
   SHARED SECTION STYLING
========================================= */

const sectionClass =
  "rounded-[10px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface-subtle)] p-4";

const labelClass =
  "mb-1 block text-[11px] font-medium leading-normal text-[color:var(--expert-text-secondary)]";

const valueClass =
  "break-words text-[12px] font-semibold leading-relaxed text-[color:var(--expert-text)]";

const badgeClass =
  "inline-flex min-h-[22px] max-w-full items-center justify-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-[16px]";

/* =========================================
   SEVERITY BADGE STYLING
========================================= */

function getSeverityStyle(severity: string) {
  switch (severity.toLowerCase()) {
    case "critical":
    case "high":
      return {
        backgroundColor: "var(--expert-badge-danger-bg)",
        color: "var(--expert-badge-danger-text)",
      };

    case "moderate":
    case "medium":
      return {
        backgroundColor: "var(--expert-badge-warning-bg)",
        color: "var(--expert-badge-warning-text)",
      };

    case "low":
      return {
        backgroundColor: "var(--expert-badge-info-bg)",
        color: "var(--expert-badge-info-text)",
      };

    default:
      return {
        backgroundColor: "var(--expert-badge-warning-bg)",
        color: "var(--expert-badge-warning-text)",
      };
  }
}

/* =========================================
   EXPERT FARMER REPORT TAB
========================================= */

export default function ExpertFarmerReportTab({
  report,
}: ExpertFarmerReportTabProps) {
  return (
    <div className="space-y-4">
      {/* =====================================
          AI PRELIMINARY TRIAGE BRIEF
      ===================================== */}

      <div className="space-y-3 rounded-[10px] border border-[var(--expert-info-border)] bg-[var(--expert-info-bg)] p-4">
        {/* AI ASSESSMENT HEADER */}

        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* AI ICON */}

            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[var(--expert-info-border)] bg-[var(--expert-surface)]">
              <Cpu
                size={18}
                strokeWidth={1.8}
                className="text-[color:var(--expert-info)]"
                aria-hidden="true"
              />
            </div>

            {/* AI TITLE AND CONFIDENCE */}

            <div className="min-w-0">
              <h3 className="font-display text-[13px] font-bold leading-tight text-[color:var(--expert-info)]">
                AI Preliminary Triage Brief
              </h3>

              {report.ai_confidence != null && (
                <p className="mt-1 text-[11px] font-medium tabular-nums text-[color:var(--expert-text-secondary)]">
                  {report.ai_confidence}% confidence
                </p>
              )}
            </div>
          </div>

          {/* SEVERITY BADGE */}

          <span
            className={`${badgeClass} shrink-0 font-bold`}
            style={getSeverityStyle(report.ai_severity)}
          >
            {report.severity_confirmed
              ? `✓ ${report.ai_severity}`
              : `Unverified AI • ${report.ai_severity}`}
          </span>
        </div>

        {/* AI CLASSIFICATION AND RATIONALE */}

        {(report.ai_classification || report.ai_rationale) && (
          <div className="border-t border-[var(--expert-info-border)] pt-3">
            <p className="break-words text-[12px] leading-relaxed text-[color:var(--expert-text)]">
              {report.ai_classification && (
                <strong className="font-bold">
                  {report.ai_classification}:{" "}
                </strong>
              )}

              <span className="text-[color:var(--expert-text-secondary)]">
                {report.ai_rationale}
              </span>
            </p>
          </div>
        )}
      </div>

      {/* =====================================
          FARMER AND GPS INFORMATION
      ===================================== */}

      <div
        className={`${sectionClass} grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2`}
      >
        {/* FARMER NAME */}

        <div className="min-w-0">
          <span className={labelClass}>Farmer Name</span>

          <strong className={valueClass}>{report.farmer_name}</strong>
        </div>

        {/* CONTACT NUMBER */}

        <div className="min-w-0">
          <span className={labelClass}>Contact Number</span>

          <strong className={`${valueClass} tabular-nums`}>
            {report.farmer_phone || "Not provided"}
          </strong>
        </div>

        {/* FARM LOCATION */}

        <div className="min-w-0">
          <span className={labelClass}>Profile-Locked Farm Location</span>

          <strong className={valueClass}>Brgy. {report.barangay}</strong>
        </div>

        {/* GPS COORDINATES */}

        <div className="min-w-0">
          <span className={labelClass}>GPS Latitude / Longitude</span>

          <strong className={`${valueClass} font-mono tabular-nums`}>
            {report.latitude != null && report.longitude != null
              ? `${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E`
              : "Not tagged"}
          </strong>
        </div>

        {/* REPORT CATEGORY */}

        <div className="min-w-0">
          <span className={labelClass}>Report Category</span>

          <strong className={valueClass}>{report.category}</strong>
        </div>

        {/* FARMER REQUESTED ACTION */}

        <div className="min-w-0">
          <span className={labelClass}>Farmer Requested Action</span>

          <span
            className={badgeClass}
            style={{
              backgroundColor: "var(--expert-badge-neutral-bg)",

              color: "var(--expert-badge-neutral-text)",
            }}
          >
            {report.requested_action}
          </span>
        </div>
      </div>

      {/* =====================================
          FARMER FIELD OBSERVATION
      ===================================== */}

      <div className={sectionClass}>
        <h3 className="mb-2 font-display text-[13px] font-bold text-[color:var(--expert-text)]">
          Farmer Field Observation
        </h3>

        <p className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-[color:var(--expert-text)]">
          {report.description}
        </p>
      </div>

      {/* =====================================
          UPLOADED CROP PHOTO
      ===================================== */}

      <div className="flex items-center gap-3.5 rounded-[10px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface-subtle)] p-3.5">
        {/* PHOTO THUMBNAIL */}

        {report.photo_url ? (
          <a
            href={report.photo_url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Inspect uploaded crop photo"
            title="Click thumbnail to inspect"
            className="group relative h-16 w-20 shrink-0 overflow-hidden rounded-[8px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface)] transition-colors hover:border-[var(--expert-primary)]"
          >
            <img
              src={report.photo_url}
              alt={`${report.crop_type} evidence`}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />

            {/* PHOTO HOVER INDICATOR */}

            <div className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              <ExternalLink
                size={17}
                strokeWidth={2}
                className="text-white"
                aria-hidden="true"
              />
            </div>
          </a>
        ) : (
          /* NO PHOTO PLACEHOLDER */

          <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-[8px] border border-[var(--expert-border-strong)] bg-[var(--expert-surface)]">
            <ImageOff
              size={22}
              strokeWidth={1.6}
              className="text-[color:var(--expert-text-muted)]"
              aria-hidden="true"
            />
          </div>
        )}

        {/* PHOTO INFORMATION */}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Camera
              size={15}
              strokeWidth={1.8}
              className="shrink-0 text-[color:var(--expert-text-secondary)]"
              aria-hidden="true"
            />

            <h3 className="font-display text-[12px] font-bold text-[color:var(--expert-text)]">
              Uploaded Crop Photo
            </h3>
          </div>

          <p className="mt-1 break-words text-[11px] leading-relaxed text-[color:var(--expert-text-secondary)]">
            {report.photo_filename
              ? `${report.photo_filename} • Click thumbnail to inspect`
              : "No photo attached to this report"}
          </p>
        </div>
      </div>
    </div>
  );
}
