import {
  Eye,
  ChevronLeft,
  ChevronRight,
  MapPin,
  ClipboardList,
  Check,
} from "lucide-react";

import type { OfficeReportItem } from "../../../lib/services/office";

interface ReportsTableProps {
  reports: OfficeReportItem[];
  totalFilteredCount: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  onInspect: (report: OfficeReportItem) => void;
}

function getSeverityBadge(report: OfficeReportItem) {
  const severity = report.ai_severity.toLowerCase();

  switch (severity) {
    case "critical":
    case "high":
      return {
        className:
          "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]",
        dotClassName: "bg-[var(--office-danger)]",
      };

    case "low":
      return {
        className:
          "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]",
        dotClassName: "bg-[var(--office-success)]",
      };

    default:
      return {
        className:
          "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]",
        dotClassName: "bg-[var(--office-warning)]",
      };
  }
}

function getStatusBadge(status: string) {
  const normalized = status.toLowerCase();

  if (["verified", "approved"].includes(normalized)) {
    return {
      label: "Verified",
      className:
        "border-[var(--office-primary)] bg-[var(--office-primary-soft)] text-[color:var(--office-primary)]",
      dotClassName: "bg-[var(--office-primary)]",
    };
  }

  if (["in_field", "under_review", "in_progress"].includes(normalized)) {
    return {
      label: "Under Review",
      className:
        "border-[var(--office-info)] bg-[var(--office-info-bg)] text-[color:var(--office-info)]",
      dotClassName: "bg-[var(--office-info)]",
    };
  }

  if (normalized === "needs_info") {
    return {
      label: "Field Inspection",
      className:
        "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]",
      dotClassName: "bg-[var(--office-warning)]",
    };
  }

  if (normalized === "rejected") {
    return {
      label: "Rejected",
      className:
        "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]",
      dotClassName: "bg-[var(--office-danger)]",
    };
  }

  if (["resolved", "dispatched"].includes(normalized)) {
    return {
      label: "Resolved",
      className:
        "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]",
      dotClassName: "bg-[var(--office-success)]",
    };
  }

  return {
    label: "Pending Review",
    className:
      "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]",
    dotClassName: "bg-[var(--office-warning)]",
  };
}

export default function ReportsTable({
  reports,
  totalFilteredCount,
  page,
  pageSize,
  onPageChange,
  onInspect,
}: ReportsTableProps) {
  const totalPages = Math.max(1, Math.ceil(totalFilteredCount / pageSize));

  const startIdx = totalFilteredCount === 0 ? 0 : (page - 1) * pageSize + 1;

  const endIdx = Math.min(page * pageSize, totalFilteredCount);

  const headerClass =
    "px-4 py-4 text-[11px] font-bold uppercase tracking-[0.055em] text-[color:var(--office-text)]";

  return (
    <div className="overflow-hidden rounded-[10px] border border-[var(--office-border)] bg-[var(--office-surface)] shadow-sm">
      {/* Reports Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] border-collapse text-left">
          {/* Table Header */}
          <thead>
            <tr
              className="border-b-2"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--office-surface) 75%, var(--office-primary) 25%)",
                borderBottomColor:
                  "color-mix(in srgb, var(--office-border) 55%, var(--office-primary) 45%)",
              }}
            >
              <th
                scope="col"
                className={`${headerClass} whitespace-nowrap pl-5`}
              >
                Report ID
              </th>

              <th scope="col" className={`${headerClass} whitespace-nowrap`}>
                Date &amp; Farmer
              </th>

              <th scope="col" className={headerClass}>
                Registered Barangay
                <span className="mt-1 block text-[10px] font-semibold tracking-normal text-[color:var(--office-text)]">
                  + GPS Coordinates
                </span>
              </th>

              <th scope="col" className={`${headerClass} whitespace-nowrap`}>
                Crop &amp; Category
              </th>

              <th scope="col" className={`${headerClass} whitespace-nowrap`}>
                AI Severity
              </th>

              <th scope="col" className={`${headerClass} whitespace-nowrap`}>
                Requested Action
              </th>

              <th scope="col" className={`${headerClass} whitespace-nowrap`}>
                Status
              </th>

              <th scope="col" className={`${headerClass} pr-5 text-right`}>
                Action
              </th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-[var(--office-border)] text-[12px]">
            {reports.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-16">
                  <div className="flex flex-col items-center justify-center text-center">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg border border-[var(--office-primary)] bg-[var(--office-primary-soft)] text-[color:var(--office-primary)]">
                      <ClipboardList size={23} strokeWidth={1.8} />
                    </div>

                    <p className="text-sm font-bold text-[color:var(--office-text)]">
                      No reports found
                    </p>

                    <p className="mt-1 text-xs text-[color:var(--office-text-muted)]">
                      No farmer reports match the active filters.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              reports.map((report) => {
                const severityBadge = getSeverityBadge(report);
                const statusBadge = getStatusBadge(report.status);

                const formattedDate = new Date(
                  report.created_at,
                ).toLocaleDateString("en-PH", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });

                return (
                  <tr
                    key={report.id}
                    className="odd:bg-[var(--office-surface)] even:bg-[#E9EEEF] dark:even:bg-[var(--office-surface-subtle)] transition-colors duration-150 hover:bg-[var(--office-surface-hover)]"
                  >
                    {/* Report ID */}
                    <td className="whitespace-nowrap px-5 py-4 align-middle">
                      <span className="font-mono text-[12px] font-semibold text-[color:var(--office-text)]">
                        {report.reference_code}
                      </span>
                    </td>

                    {/* Farmer and Date */}
                    <td className="px-4 py-4 align-middle">
                      <p className="text-[13px] font-bold text-[color:var(--office-text)]">
                        {report.farmer_name}
                      </p>

                      <p className="mt-1 whitespace-nowrap text-[11px] font-medium text-[color:var(--office-text-muted)]">
                        {formattedDate}
                      </p>
                    </td>

                    {/* Barangay and GPS */}
                    <td className="px-4 py-4 align-middle">
                      <div className="flex items-center gap-1.5">
                        <MapPin
                          size={14}
                          strokeWidth={2}
                          className="shrink-0 text-[color:var(--office-primary)]"
                        />

                        <span className="text-[13px] font-semibold text-[color:var(--office-text)]">
                          {report.barangay}
                        </span>
                      </div>

                      <p className="mt-1 whitespace-nowrap pl-5 font-mono text-[10px] font-medium text-[color:var(--office-text)]">
                        {report.latitude != null && report.longitude != null
                          ? `${Math.abs(report.latitude).toFixed(4)}° ${
                              report.latitude >= 0 ? "N" : "S"
                            }, ${Math.abs(report.longitude).toFixed(4)}° ${
                              report.longitude >= 0 ? "E" : "W"
                            }`
                          : "GPS Pending"}
                      </p>
                    </td>

                    {/* Crop and Category */}
                    <td className="px-4 py-4 align-middle">
                      <p className="text-[13px] font-semibold capitalize text-[color:var(--office-text)]">
                        {report.crop_type}
                      </p>

                      <p className="mt-1 text-[11px] font-medium text-[color:var(--office-text-muted)]">
                        {report.category}
                      </p>
                    </td>

                    {/* AI Severity */}
                    <td className="px-4 py-4 align-middle">
                      <div className="flex flex-col items-start gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] border px-2.5 py-1 text-[11px] font-bold capitalize ${severityBadge.className}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 shrink-0 rounded-full ${severityBadge.dotClassName}`}
                          />

                          {report.ai_severity}
                        </span>

                        {report.severity_confirmed ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold text-[color:var(--office-success)]">
                            <Check size={12} strokeWidth={2.5} />
                            Confirmed
                          </span>
                        ) : (
                          <span className="whitespace-nowrap text-[10px] font-medium text-[color:var(--office-text)]">
                            Unverified AI
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Requested Action */}
                    <td className="px-4 py-4 align-middle">
                      <span className="inline-flex rounded-[5px] border border-[var(--office-border)] bg-[var(--office-surface-subtle)] px-2.5 py-1.5 text-[11px] font-semibold leading-relaxed text-[color:var(--office-text)]">
                        {report.requested_action}
                      </span>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4 align-middle">
                      <span
                        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${statusBadge.className}`}
                      >
                        <span
                          className={`h-1.5 w-1.5 shrink-0 rounded-full ${statusBadge.dotClassName}`}
                        />

                        {statusBadge.label}
                      </span>
                    </td>

                    {/* Inspect Action */}
                    <td className="px-5 py-4 text-right align-middle">
                      <button
                        type="button"
                        onClick={() => onInspect(report)}
                        aria-label={`Inspect report ${report.reference_code}`}
                        className="inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[6px] border border-[var(--office-primary)] bg-[var(--office-primary)] px-3.5 py-2 text-xs font-semibold text-[color:var(--office-on-primary)] shadow-2xs transition-colors hover:border-[var(--office-primary-hover)] hover:bg-[var(--office-primary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--office-primary)]"
                      >
                        <Eye size={15} strokeWidth={2} />
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--office-border)] bg-[var(--office-surface-subtle)] px-5 py-3">
        {/* Report Count */}
        <p className="text-xs font-medium text-[color:var(--office-text-muted)]">
          Showing{" "}
          <span className="font-bold text-[color:var(--office-text)]">
            {startIdx}–{endIdx}
          </span>{" "}
          of{" "}
          <span className="font-bold text-[color:var(--office-text)]">
            {totalFilteredCount}
          </span>{" "}
          reports
        </p>

        {/* Pagination Controls */}
        <nav
          aria-label="Reports pagination"
          className="flex items-center gap-3"
        >
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label="Previous page"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[var(--office-border)] bg-[var(--office-surface)] px-3 text-xs font-semibold text-[color:var(--office-text)] transition-colors enabled:cursor-pointer enabled:hover:border-[var(--office-primary)] enabled:hover:bg-[var(--office-primary-soft)] enabled:hover:text-[color:var(--office-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={15} strokeWidth={2} />
            Previous
          </button>

          <span className="whitespace-nowrap text-xs font-medium text-[color:var(--office-text)]">
            Page <span className="font-bold">{page}</span> of {totalPages}
          </span>

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            aria-label="Next page"
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[var(--office-border)] bg-[var(--office-surface)] px-3 text-xs font-semibold text-[color:var(--office-text)] transition-colors enabled:cursor-pointer enabled:hover:border-[var(--office-primary)] enabled:hover:bg-[var(--office-primary-soft)] enabled:hover:text-[color:var(--office-primary)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight size={15} strokeWidth={2} />
          </button>
        </nav>
      </div>
    </div>
  );
}
