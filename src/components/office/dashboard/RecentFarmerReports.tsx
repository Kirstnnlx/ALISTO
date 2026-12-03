import { ArrowRight, Calendar, ImageOff, MapPin } from "lucide-react";
import type { OfficeReportItem } from "../../../lib/services/office";

interface RecentFarmerReportsSectionProps {
  reports: OfficeReportItem[];
  loading: boolean;
  onViewMore: () => void;
  onSelectReport: (reportId: string) => void;
}

function getOfficeStatusBadge(status: string): {
  label: string;
  className: string;
} {
  switch (status.toLowerCase()) {
    case "resolved":
      return {
        label: "Resolved",
        className: "bg-emerald-100 text-emerald-800",
      };
    case "rejected":
      return {
        label: "Rejected",
        className: "bg-rose-100 text-rose-800",
      };
    case "verified":
      return {
        label: "Ready for Release",
        className: "bg-teal-100 text-teal-800",
      };
    case "under_review":
    case "needs_info":
      return {
        label: "In Progress",
        className: "bg-sky-100 text-sky-800",
      };
    case "pending":
    default:
      return {
        label: "Pending",
        className: "bg-amber-100 text-amber-800",
      };
  }
}

export default function RecentFarmerReportsSection({
  reports,
  loading,
  onViewMore,
  onSelectReport,
}: RecentFarmerReportsSectionProps) {
  return (
    <div className="rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-alisto-primary">
            Recent Farmer Reports
          </h2>
          <p className="text-xs text-alisto-muted">
            Latest farmer incident submissions across Batangas City
          </p>
        </div>

        <button
          type="button"
          onClick={onViewMore}
          className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-primary/20 bg-white px-3.5 py-2 text-xs font-semibold text-alisto-primary hover:bg-alisto-primary hover:text-white"
        >
          <span>View More Reports</span>
          <ArrowRight size={14} />
        </button>
      </div>

      {reports.length === 0 && !loading ? (
        <div className="rounded-xl border border-dashed border-alisto-surface-border bg-white p-8 text-center text-xs text-alisto-muted">
          No farmer reports submitted yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {reports.map((report) => {
            const formattedDate = new Date(
              report.created_at
            ).toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            const severityLabel = report.severity_confirmed
              ? `✓ ${report.ai_severity}`
              : `AI • ${report.ai_severity}`;
            const statusBadge = getOfficeStatusBadge(report.status);

            return (
              <div
                key={report.id}
                onClick={() => onSelectReport(report.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    onSelectReport(report.id);
                  }
                }}
                className="flex flex-col justify-between rounded-xl border border-alisto-surface-border bg-white p-4 transition hover:border-alisto-primary/40 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="font-mono text-[11px] font-bold text-alisto-muted">
                        {report.reference_code}
                      </span>

                      <h3 className="mt-0.5 truncate font-display text-sm font-bold capitalize text-alisto-primary">
                        {report.crop_type}
                      </h3>

                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-alisto-muted">
                        <span className="inline-flex items-center gap-1 font-medium text-alisto-terracotta-dark">
                          <MapPin size={11} className="shrink-0" />
                          Brgy. {report.barangay}
                        </span>
                        <span aria-hidden="true">•</span>
                        <span>
                          Farmer:{" "}
                          <span className="font-medium text-alisto-text">
                            {report.farmer_name}
                          </span>
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          report.ai_severity.toLowerCase() === "critical"
                            ? "bg-alisto-danger/10 text-alisto-danger"
                            : "bg-alisto-amber/20 text-alisto-earth"
                        }`}
                      >
                        {severityLabel}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <p className="line-clamp-3 flex-1 text-xs leading-relaxed text-alisto-text/85">
                      {report.description}
                    </p>
                    {report.photo_url ? (
                      <img
                        src={report.photo_url}
                        alt={`${report.crop_type} in ${report.barangay}`}
                        className="h-14 w-14 shrink-0 rounded-lg border border-alisto-surface-border object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-alisto-surface-border bg-alisto-surface text-alisto-muted">
                        <ImageOff size={16} />
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-alisto-surface-border pt-2.5 text-[11px] text-alisto-muted">
                  <span className="flex items-center gap-1">
                    <Calendar size={12} />
                    {formattedDate}
                  </span>
                  <span className="font-semibold text-alisto-leaf">
                    {report.requested_action}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}