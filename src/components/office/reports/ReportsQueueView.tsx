import { useState, useMemo } from "react";
import { RefreshCw, LayoutDashboard, ChevronRight } from "lucide-react";
import type { OfficeReportItem } from "../../../lib/services/office";
import type { ExpertWithCaseload } from "../dashboard/FieldExpertsList";
import ReportsFilterBar, { type ReportStatusTab } from "./ReportsFilterBar";
import ReportsTable from "./ReportsTable";
import ReportInspectDrawer from "./ReportInspectDrawer";

interface ReportsQueueViewProps {
  reports: OfficeReportItem[];
  experts: ExpertWithCaseload[];
  officerId?: string;
  initialReportId?: string | null;
  onRefresh: () => Promise<void>;
}

const PAGE_SIZE = 5;

export default function ReportsQueueView({
  reports,
  experts,
  officerId,
  initialReportId,
  onRefresh,
}: ReportsQueueViewProps) {
  const [statusTab, setStatusTab] = useState<ReportStatusTab>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [barangayFilter, setBarangayFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [inspectedReportId, setInspectedReportId] = useState<string | null>(
    initialReportId ?? null,
  );
  const [refreshing, setRefreshing] = useState(false);

  const counts = useMemo(() => {
    let pending = 0;
    let underReview = 0;
    let needsInfo = 0;
    let verified = 0;
    let rejected = 0;
    let resolved = 0;

    for (const r of reports) {
      const s = r.status.toLowerCase();
      if (["verified", "approved"].includes(s)) verified++;
      else if (["under_review", "in_field", "in_progress"].includes(s))
        underReview++;
      else if (["needs_info", "returned", "incomplete"].includes(s))
        needsInfo++;
      else if (["rejected", "declined"].includes(s)) rejected++;
      else if (["resolved", "dispatched"].includes(s)) resolved++;
      else pending++;
    }

    return {
      all: reports.length,
      pending,
      under_review: underReview,
      needs_info: needsInfo,
      verified,
      rejected,
      resolved,
    };
  }, [reports]);

  const barangayOptions = useMemo(() => {
    const unique = new Set(reports.map((r) => r.barangay).filter(Boolean));
    return Array.from(unique).sort();
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const s = r.status.toLowerCase();

      if (
        statusTab === "pending" &&
        !["pending", "pending_review", "submitted"].includes(s)
      ) {
        return false;
      }
      if (
        statusTab === "under_review" &&
        !["under_review", "in_field", "in_progress"].includes(s)
      ) {
        return false;
      }
      if (
        statusTab === "needs_info" &&
        !["needs_info", "returned", "incomplete"].includes(s)
      ) {
        return false;
      }
      if (statusTab === "verified" && !["verified", "approved"].includes(s)) {
        return false;
      }
      if (statusTab === "rejected" && !["rejected", "declined"].includes(s)) {
        return false;
      }
      if (statusTab === "resolved" && !["resolved", "dispatched"].includes(s)) {
        return false;
      }

      if (
        severityFilter !== "all" &&
        r.ai_severity.toLowerCase() !== severityFilter
      ) {
        return false;
      }

      if (barangayFilter !== "all" && r.barangay !== barangayFilter) {
        return false;
      }

      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const hit =
          r.reference_code.toLowerCase().includes(q) ||
          r.farmer_name.toLowerCase().includes(q) ||
          r.crop_type.toLowerCase().includes(q) ||
          r.barangay.toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [reports, statusTab, severityFilter, barangayFilter, searchQuery]);

  const paginatedReports = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredReports.slice(start, start + PAGE_SIZE);
  }, [filteredReports, page]);

  const inspectedReport = useMemo(
    () => reports.find((r) => r.id === inspectedReportId) ?? null,
    [reports, inspectedReportId],
  );

  return (
    <div className="space-y-4">
      {/* PAGE HEADER */}
      <div className="space-y-2 border-b border-[var(--office-border)] pb-3">
        {/* BREADCRUMB */}
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--office-text-secondary)]">
          <LayoutDashboard size={14} strokeWidth={1.8} aria-hidden="true" />

          <span>Workspace</span>

          <ChevronRight size={12} aria-hidden="true" />

          <span className="font-semibold text-[color:var(--office-primary)]">
            Reports &amp; Resources
          </span>
        </div>

        {/* PAGE TITLE AND REFRESH */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
              Reports &amp; Resources
            </h1>

            <p className="mt-0.5 text-[12px] leading-normal text-[color:var(--office-text-secondary)]">
              Review farmer reports, validate field findings, and endorse OCVAS
              agricultural resources
            </p>
          </div>

          <button
            type="button"
            disabled={refreshing}
            aria-busy={refreshing}
            onClick={async () => {
              setRefreshing(true);
              try {
                await onRefresh();
              } finally {
                setRefreshing(false);
              }
            }}
            className="group inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--office-border)] bg-[var(--office-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              strokeWidth={1.8}
              aria-hidden="true"
              className={`text-[color:var(--office-primary)] ${
                refreshing
                  ? "animate-spin motion-reduce:animate-none"
                  : "transition-transform duration-300 motion-safe:group-hover:rotate-45"
              }`}
            />

            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>
        </div>
      </div>

      <ReportsFilterBar
        counts={counts}
        statusTab={statusTab}
        onStatusTabChange={(tab) => {
          setStatusTab(tab);
          setPage(1);
        }}
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPage(1);
        }}
        severityFilter={severityFilter}
        onSeverityChange={(val) => {
          setSeverityFilter(val);
          setPage(1);
        }}
        barangayFilter={barangayFilter}
        onBarangayChange={(val) => {
          setBarangayFilter(val);
          setPage(1);
        }}
        barangayOptions={barangayOptions}
      />

      <ReportsTable
        reports={paginatedReports}
        totalFilteredCount={filteredReports.length}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        onInspect={(report) => setInspectedReportId(report.id)}
      />

      <ReportInspectDrawer
        key={inspectedReport?.id ?? "closed"}
        report={inspectedReport}
        experts={experts}
        officerId={officerId}
        onClose={() => setInspectedReportId(null)}
        onRefresh={onRefresh}
      />
    </div>
  );
}
