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
        className:
          "bg-[var(--office-success-bg)] text-[color:var(--office-success)]",
      };
    case "rejected":
      return {
        label: "Rejected",
        className:
          "bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]",
      };
    case "verified":
      return {
        label: "Ready for Release",
        className:
          "bg-[var(--office-primary-soft)] text-[color:var(--office-primary)]",
      };
    case "under_review":
    case "needs_info":
      return {
        label: "In Progress",
        className: "bg-[var(--office-info-bg)] text-[color:var(--office-info)]",
      };
    case "pending":
    default:
      return {
        label: "Pending",
        className:
          "bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]",
      };
  }
}

export default function RecentFarmerReportsSection({
  reports,
  loading,
  onViewMore,
  onSelectReport,
}: RecentFarmerReportsSectionProps) {
  const recentReports = reports.slice(0, 6);

  return (
    <div className="rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5 shadow-[var(--office-shadow-sm)]">
      {/* SECTION HEADER */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-[color:var(--office-text)]">
            Recent Farmer Reports
          </h2>
          <p className="mt-1 text-[11px] text-[color:var(--office-text-secondary)]">
            Latest farmer incident submissions across Batangas City
          </p>
        </div>

        <button
          type="button"
          onClick={onViewMore}
          className="group inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-lg bg-[var(--office-primary)] px-3 py-2 text-xs font-semibold text-[color:var(--office-on-primary)] transition-colors hover:bg-[var(--office-primary-hover)]"
        >
          <span>View All Reports</span>
          <ArrowRight
            size={14}
            strokeWidth={1.8}
            aria-hidden="true"
            className="transition-transform motion-safe:group-hover:translate-x-0.5"
          />
        </button>
      </div>

      {/* EMPTY STATE */}
      {reports.length === 0 && !loading ? (
        <div className="rounded-lg border border-dashed border-[var(--office-border-strong)] bg-[var(--office-surface)] p-6 text-center text-xs text-[color:var(--office-text-muted)]">
          No farmer reports submitted yet.
        </div>
      ) : (
        <div className="grid auto-rows-fr grid-cols-3 gap-3">
          {recentReports.map((report) => {
            const formattedDate = new Date(
              report.created_at,
            ).toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
            });

            const severityLabel = report.severity_confirmed
              ? `✓ ${report.ai_severity}`
              : `AI • ${report.ai_severity}`;

            const statusBadge = getOfficeStatusBadge(report.status);

            const severityColor =
              report.ai_severity.toLowerCase() === "critical"
                ? "border-[var(--office-danger)] text-[color:var(--office-danger)]"
                : report.ai_severity.toLowerCase() === "low"
                  ? "border-[var(--office-success)] text-[color:var(--office-success)]"
                  : "border-[var(--office-warning)] text-[color:var(--office-warning)]";

            return (
              <div
                key={report.id}
                onClick={() => onSelectReport(report.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectReport(report.id);
                  }
                }}
                className="flex min-w-0 cursor-pointer flex-col justify-between rounded-lg border border-[var(--office-border-strong)] bg-[var(--office-bg)] p-3 transition-colors hover:border-[var(--office-primary)] hover:shadow-[var(--office-shadow-sm)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--office-primary)]"
              >
                <div>
                  {/* REPORT HEADER */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <span className="block truncate font-mono text-[10px] font-semibold text-[color:var(--office-text-muted)]">
                        {report.reference_code}
                      </span>

                      <h3 className="mt-0.5 truncate font-display text-sm font-bold capitalize text-[color:var(--office-text)]">
                        {report.crop_type}
                      </h3>

                      <div className="mt-1 space-y-0.5 text-[11px] text-[color:var(--office-text-secondary)]">
                        <span className="flex min-w-0 items-center gap-1 font-medium text-[color:var(--office-primary)]">
                          <MapPin
                            size={12}
                            strokeWidth={1.8}
                            className="shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            Brgy. {report.barangay}
                          </span>
                        </span>

                        <p className="truncate">
                          Farmer:{" "}
                          <span className="font-medium text-[color:var(--office-text)]">
                            {report.farmer_name}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* STATUS AND SEVERITY */}
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span
                        className={`whitespace-nowrap rounded-[5px] border border-current px-1.5 py-0.5 text-[10px] font-semibold ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>

                      <span
                        className={`whitespace-nowrap rounded-[5px] border bg-transparent px-1.5 py-0.5 text-[10px] font-semibold ${severityColor}`}
                      >
                        {severityLabel}
                      </span>
                    </div>
                  </div>

                  {/* DESCRIPTION AND PHOTO */}
                  <div className="mt-2 flex h-11 items-start gap-2">
                    <p className="line-clamp-2 min-w-0 flex-1 break-words text-xs leading-[18px] text-[color:var(--office-text-secondary)]">
                      {report.description}
                    </p>

                    {report.photo_url ? (
                      <img
                        src={report.photo_url}
                        alt={`${report.crop_type} in ${report.barangay}`}
                        className="h-11 w-11 shrink-0 rounded-md border border-[var(--office-border)] object-cover"
                      />
                    ) : (
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-[var(--office-border)] bg-[var(--office-surface-subtle)] text-[color:var(--office-text-muted)]">
                        <ImageOff
                          size={16}
                          strokeWidth={1.7}
                          aria-hidden="true"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* REPORT FOOTER */}
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-[var(--office-border)] pt-2 text-[10px]">
                  <span className="flex shrink-0 items-center gap-1 text-[color:var(--office-text-muted)]">
                    <Calendar size={12} strokeWidth={1.8} aria-hidden="true" />
                    {formattedDate}
                  </span>

                  <span className="min-w-0 truncate text-right font-semibold text-[color:var(--office-primary)]">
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
