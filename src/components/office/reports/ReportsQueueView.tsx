import { useState, useMemo } from "react";
import { RefreshCw } from "lucide-react";
import type { OfficeReportItem } from "../../../lib/services/office";
import type { ExpertWithCaseload } from "../dashboard/FieldExpertsList";
import ReportsFilterBar, {
  type ReportStatusTab,
} from "./ReportsFilterBar";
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
    initialReportId ?? null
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
      if (
        statusTab === "resolved" &&
        !["resolved", "dispatched"].includes(s)
      ) {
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
    [reports, inspectedReportId]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-alisto-primary">
            Reports &amp; Resources
          </h1>
          <p className="mt-0.5 text-sm text-alisto-muted">
            Review farmer reports, validate field findings, and endorse OCVAS
            agricultural resources
          </p>
        </div>

        <button
          type="button"
          disabled={refreshing}
          onClick={async () => {
            setRefreshing(true);
            try {
              await onRefresh();
            } finally {
              setRefreshing(false);
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-white px-3.5 py-2.5 text-xs font-semibold text-alisto-primary hover:border-alisto-primary disabled:opacity-50"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          <span>Refresh</span>
        </button>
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