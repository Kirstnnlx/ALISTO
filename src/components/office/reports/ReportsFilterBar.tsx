import { Search, ChevronDown } from "lucide-react";

export type ReportStatusTab =
  | "all"
  | "pending"
  | "under_review"
  | "needs_info"
  | "verified"
  | "resolved"
  | "rejected";

interface StatusCounts {
  all: number;
  pending: number;
  under_review: number;
  needs_info: number;
  verified: number;
  resolved: number;
  rejected: number;
}

interface ReportsFilterBarProps {
  counts: StatusCounts;
  statusTab: ReportStatusTab;
  onStatusTabChange: (tab: ReportStatusTab) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  severityFilter: string;
  onSeverityChange: (val: string) => void;
  barangayFilter: string;
  onBarangayChange: (val: string) => void;
  barangayOptions: string[];
}

export default function ReportsFilterBar({
  counts,
  statusTab,
  onStatusTabChange,
  searchQuery,
  onSearchChange,
  severityFilter,
  onSeverityChange,
  barangayFilter,
  onBarangayChange,
  barangayOptions,
}: ReportsFilterBarProps) {
  const tabs: Array<{ key: ReportStatusTab; label: string }> = [
    { key: "all", label: `All (${counts.all})` },
    { key: "pending", label: `Pending Review (${counts.pending})` },
    { key: "under_review", label: `Under Review (${counts.under_review})` },
    ...(counts.needs_info > 0
      ? [{ key: "needs_info" as const, label: `Needs Info (${counts.needs_info})` }]
      : []),
    { key: "verified", label: `Verified (${counts.verified})` },
    { key: "resolved", label: `Resolved (${counts.resolved})` },
    ...(counts.rejected > 0
      ? [{ key: "rejected" as const, label: `Rejected (${counts.rejected})` }]
      : []),
  ];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alisto-surface-border bg-white p-3.5 shadow-2xs">
      {/* Left Status Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {tabs.map((tab) => {
          const active = statusTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => onStatusTabChange(tab.key)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? "bg-alisto-primary text-white shadow-2xs"
                  : "border border-alisto-surface-border bg-alisto-surface/60 text-alisto-text hover:border-alisto-primary/40"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Right Search + Severity + Barangay */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-50">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-alisto-muted"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search ID, farmer, crop..."
            className="w-full rounded-xl border border-alisto-surface-border bg-alisto-surface/40 py-2 pr-3 pl-9 text-xs text-alisto-text placeholder:text-alisto-muted focus:border-alisto-primary focus:bg-white focus:outline-none"
          />
        </div>

        <div className="relative">
          <select
            value={severityFilter}
            onChange={(e) => onSeverityChange(e.target.value)}
            aria-label="Filter by severity"
            className="appearance-none rounded-xl border border-alisto-surface-border bg-white py-2 pr-8 pl-3.5 text-xs font-medium text-alisto-text focus:border-alisto-primary focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-alisto-muted"
          />
        </div>

        <div className="relative">
          <select
            value={barangayFilter}
            onChange={(e) => onBarangayChange(e.target.value)}
            aria-label="Filter by barangay"
            className="appearance-none rounded-xl border border-alisto-surface-border bg-white py-2 pr-8 pl-3.5 text-xs font-medium text-alisto-text focus:border-alisto-primary focus:outline-none"
          >
            <option value="all">All Barangays</option>
            {barangayOptions.map((brgy) => (
              <option key={brgy} value={brgy}>
                {brgy}
              </option>
            ))}
          </select>
          <ChevronDown
            size={14}
            className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-alisto-muted"
          />
        </div>
      </div>
    </div>
  );
}