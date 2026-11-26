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
  const sev = report.ai_severity.toLowerCase();
  const label = report.severity_confirmed
    ? `✓ ${report.ai_severity}`
    : `Unverified AI • ${report.ai_severity}`;

  if (sev === "critical") {
    return {
      label,
      className:
        "border border-alisto-danger/30 bg-alisto-danger/10 text-alisto-danger",
    };
  }
  if (sev === "high") {
    return {
      label,
      className:
        "border border-alisto-terracotta/40 bg-alisto-terracotta/10 text-alisto-terracotta-dark",
    };
  }
  if (sev === "low") {
    return {
      label,
      className:
        "border border-alisto-leaf/35 bg-alisto-leaf/10 text-alisto-leaf",
    };
  }
  return {
    label,
    className:
      "border border-alisto-amber/50 bg-alisto-amber/20 text-alisto-earth",
  };
}

function getStatusBadge(status: string) {
  const normalized = status.toLowerCase();
  if (["verified", "approved"].includes(normalized)) {
    return {
      label: "Verified",
      className: "border border-purple-200 bg-purple-50 text-purple-700",
    };
  }
  if (["in_field", "under_review", "in_progress"].includes(normalized)) {
    return {
      label: "Under Review",
      className: "border border-sky-200 bg-sky-50 text-sky-700",
    };
  }
  if (normalized === "needs_info") {
    return {
      label: "Needs Info",
      className: "border border-orange-200 bg-orange-50 text-orange-700",
    };
  }
  if (normalized === "rejected") {
    return {
      label: "Rejected",
      className:
        "border border-alisto-danger/30 bg-alisto-danger/10 text-alisto-danger",
    };
  }
  if (["resolved", "dispatched"].includes(normalized)) {
    return {
      label: "Resolved",
      className:
        "border border-alisto-leaf/30 bg-alisto-leaf/15 text-alisto-leaf",
    };
  }
  return {
    label: "Pending Review",
    className: "border border-amber-300/70 bg-amber-50 text-amber-800",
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

  return (
    <div className="overflow-hidden rounded-2xl border border-alisto-surface-border bg-white shadow-2xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-245 border-collapse text-left">
          <thead>
            <tr className="border-b border-alisto-surface-border bg-alisto-surface/70 text-[11px] font-bold tracking-wider text-alisto-muted uppercase">
              <th className="px-5 py-3.5">Report ID</th>
              <th className="px-4 py-3.5">Date &amp; Farmer</th>
              <th className="px-4 py-3.5">Registered Barangay + GPS</th>
              <th className="px-4 py-3.5">Crop &amp; Category</th>
              <th className="px-4 py-3.5">AI Severity</th>
              <th className="px-4 py-3.5">Requested Action</th>
              <th className="px-4 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Action</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-alisto-surface-border text-xs">
            {reports.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-12 text-center text-xs text-alisto-muted"
                >
                  No farmer reports match the active filters.
                </td>
              </tr>
            ) : (
              reports.map((report) => {
                const sevBadge = getSeverityBadge(report);
                const statusBadge = getStatusBadge(report.status);
                const formattedDate = new Date(
                  report.created_at
                ).toLocaleDateString("en-PH", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });

                return (
                  <tr
                    key={report.id}
                    className="transition hover:bg-alisto-surface/45"
                  >
                    <td className="px-5 py-4 font-mono text-xs font-bold text-alisto-primary">
                      {report.reference_code}
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-semibold text-alisto-text">
                        {report.farmer_name}
                      </div>
                      <div className="mt-0.5 text-[11px] text-alisto-muted">
                        {formattedDate}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-semibold text-alisto-text">
                        {report.barangay}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-alisto-muted">
                        {report.latitude != null && report.longitude != null
                          ? `${report.latitude.toFixed(4)}° N, ${report.longitude.toFixed(4)}° E`
                          : "GPS Pending"}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <div className="font-semibold capitalize text-alisto-text">
                        {report.crop_type}
                      </div>
                      <div className="mt-0.5 text-[11px] text-alisto-muted">
                        {report.category}
                      </div>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${sevBadge.className}`}
                      >
                        {sevBadge.label}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span className="inline-flex items-center rounded-full border border-alisto-surface-border bg-alisto-surface px-2.5 py-1 text-[11px] font-semibold text-alisto-earth">
                        {report.requested_action}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => onInspect(report)}
                        className="rounded-xl bg-alisto-primary px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-alisto-plum"
                      >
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
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-alisto-surface-border bg-alisto-surface/30 px-5 py-3.5 text-xs">
        <span className="text-alisto-muted">
          Showing{" "}
          <strong className="font-semibold text-alisto-text">
            {startIdx}–{endIdx}
          </strong>{" "}
          of{" "}
          <strong className="font-semibold text-alisto-text">
            {totalFilteredCount}
          </strong>{" "}
          reports
        </span>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 font-semibold text-alisto-text transition hover:border-alisto-primary/40 disabled:cursor-not-allowed disabled:opacity-45"
          >
            ← Prev
          </button>
          <span className="font-semibold text-alisto-text">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="rounded-xl border border-alisto-surface-border bg-white px-3 py-1.5 font-semibold text-alisto-text transition hover:border-alisto-primary/40 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Next →
          </button>
        </div>
      </div>
    </div>
  );
}