import { Cpu, Camera, ImageOff } from "lucide-react";
import type { ExpertAssignedCase } from "../../../lib/services/expert";

interface ExpertFarmerReportTabProps {
  report: ExpertAssignedCase;
}

export default function ExpertFarmerReportTab({
  report,
}: ExpertFarmerReportTabProps) {
  return (
    <div className="space-y-4">
      {/* AI Preliminary Triage Brief */}
      <div className="space-y-1.5 rounded-2xl border border-alisto-leaf bg-alisto-olive/20 p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-bold text-alisto-primary">
            <Cpu size={14} />
            <span>
              AI Preliminary Triage Brief
              {report.ai_confidence != null
                ? ` (${report.ai_confidence}% confidence)`
                : ""}
            </span>
          </div>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
            {report.severity_confirmed
              ? `✓ ${report.ai_severity}`
              : `Unverified AI • ${report.ai_severity}`}
          </span>
        </div>

        {(report.ai_classification || report.ai_rationale) && (
          <p className="leading-relaxed text-alisto-text">
            {report.ai_classification && (
              <strong>{report.ai_classification}: </strong>
            )}
            <span className="text-alisto-muted">{report.ai_rationale}</span>
          </p>
        )}
      </div>

      {/* Farmer & GPS Grid */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs sm:grid-cols-2">
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Farmer Name
          </span>
          <strong className="text-alisto-text">{report.farmer_name}</strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Contact Number
          </span>
          <strong className="text-alisto-text">
            {report.farmer_phone || "Not provided"}
          </strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Profile-Locked Farm Location
          </span>
          <strong className="text-alisto-text">Brgy. {report.barangay}</strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            GPS Latitude / Longitude
          </span>
          <strong className="font-mono text-alisto-text">
            {report.latitude != null && report.longitude != null
              ? `${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E`
              : "Not tagged"}
          </strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Report Category
          </span>
          <strong className="text-alisto-text">{report.category}</strong>
        </div>
        <div>
          <span className="block text-[11px] text-alisto-muted">
            Farmer Requested Action
          </span>
          <span className="mt-0.5 inline-block rounded-lg bg-alisto-terracotta/15 px-2 py-0.5 text-[11px] font-semibold text-alisto-terracotta-dark">
            {report.requested_action}
          </span>
        </div>
      </div>

      {/* Farmer Field Observation */}
      <div className="rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 text-xs">
        <span className="mb-1 block text-[11px] font-bold text-alisto-muted">
          Farmer Field Observation
        </span>
        <p className="leading-relaxed text-alisto-text">{report.description}</p>
      </div>

      {/* Photo Evidence */}
      <div className="flex items-center gap-3.5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-3.5">
        {report.photo_url ? (
          <a
            href={report.photo_url}
            target="_blank"
            rel="noreferrer"
            className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-alisto-surface-border"
          >
            <img
              src={report.photo_url}
              alt={`${report.crop_type} evidence`}
              className="h-full w-full object-cover"
            />
          </a>
        ) : (
          <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-xl border border-alisto-surface-border bg-alisto-surface text-alisto-muted">
            <ImageOff size={18} />
          </div>
        )}
        <div className="text-xs">
          <div className="flex items-center gap-1.5 font-bold text-alisto-primary">
            <Camera size={14} />
            <span>Uploaded Crop Photo</span>
          </div>
          <p className="mt-0.5 text-[11px] text-alisto-muted">
            {report.photo_filename
              ? `${report.photo_filename} • Click thumbnail to inspect`
              : "No photo attached to this report"}
          </p>
        </div>
      </div>
    </div>
  );
}