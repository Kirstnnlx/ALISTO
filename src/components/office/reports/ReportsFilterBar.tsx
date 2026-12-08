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

/* STATUS FILTER COLORS */

const TAB_COLORS: Record<
  ReportStatusTab,
  { accent: string; activeBackground: string }
> = {
  all: {
    accent: "var(--office-text)",
    activeBackground: "#24343D",
  },
  pending: {
    accent: "var(--office-warning)",
    activeBackground: "#986921",
  },
  under_review: {
    accent: "var(--office-info)",
    activeBackground: "#365F7D",
  },
  needs_info: {
    accent: "var(--office-warning)",
    activeBackground: "#986921",
  },
  verified: {
    accent: "var(--office-primary)",
    activeBackground: "#30755D",
  },
  resolved: {
    accent: "var(--office-success)",
    activeBackground: "#24634B",
  },
  rejected: {
    accent: "var(--office-danger)",
    activeBackground: "#AB3939",
  },
};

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
  const tabs: Array<{
    key: ReportStatusTab;
    label: string;
  }> = [
    { key: "all", label: "All" },
    { key: "pending", label: "Pending Review" },
    { key: "under_review", label: "Under Review" },

    ...(counts.needs_info > 0
      ? [{ key: "needs_info" as const, label: "Field Inspection" }]
      : []),

    { key: "verified", label: "Verified" },
    { key: "resolved", label: "Resolved" },

    ...(counts.rejected > 0
      ? [{ key: "rejected" as const, label: "Rejected" }]
      : []),
  ];

  return (
    <div className="space-y-3 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] p-3.5 shadow-[var(--office-shadow-sm)]">
      {/* STATUS FILTERS */}

      <div
        role="group"
        aria-label="Filter reports by status"
        className="flex flex-wrap items-center gap-2"
      >
        {tabs.map((tab) => {
          const active = statusTab === tab.key;
          const colors = TAB_COLORS[tab.key];

          return (
            <button
              key={tab.key}
              type="button"
              aria-pressed={active}
              onClick={() => onStatusTabChange(tab.key)}
              style={{
                backgroundColor: active ? colors.activeBackground : undefined,

                borderColor: active
                  ? colors.activeBackground
                  : "var(--office-border-strong)",

                borderTopColor: active
                  ? colors.activeBackground
                  : colors.accent,

                color: active ? "#FFFFFF" : "var(--office-text)",
              }}
              className={`
                group
                inline-flex
                h-10
                cursor-pointer
                items-center
                justify-center
                gap-2.5
                whitespace-nowrap
                rounded-[6px]
                border
                border-t-[3px]
                px-3
                text-xs
                font-semibold
                transition-all
                duration-150
                focus-visible:outline-2
                focus-visible:outline-offset-2
                focus-visible:outline-[var(--office-primary)]
                ${
                  active
                    ? "shadow-2xs hover:brightness-110"
                    : "bg-[var(--office-surface)] hover:bg-[var(--office-surface-hover)]"
                }
              `}
            >
              {/* STATUS LABEL */}

              <span>{tab.label}</span>

              {/* REPORT COUNT */}

              <span
                style={{
                  backgroundColor: active
                    ? "rgba(255, 255, 255, 0.18)"
                    : "var(--office-surface-subtle)",

                  borderColor: active
                    ? "rgba(255, 255, 255, 0.4)"
                    : "var(--office-border-strong)",

                  color: active ? "#FFFFFF" : "var(--office-text)",
                }}
                className="inline-flex min-w-5 items-center justify-center rounded-[4px] border px-1.5 py-1 text-[10px] font-bold leading-none tabular-nums"
              >
                {counts[tab.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* DIVIDER */}

      <div className="h-px bg-[var(--office-border)]" />

      {/* SEARCH AND DROPDOWN FILTERS */}

      <div className="flex flex-wrap items-center gap-2.5">
        {/* SEARCH REPORTS */}

        <div className="relative min-w-60 flex-1">
          <Search
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--office-text-muted)]"
          />

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search ID, farmer, crop..."
            aria-label="Search farmer reports"
            className="h-10 w-full rounded-[6px] border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] pl-9 pr-3 text-xs font-medium text-[color:var(--office-text)] transition-colors placeholder:text-[color:var(--office-text-muted)] hover:border-[var(--office-primary)] focus:border-[var(--office-primary)] focus:bg-[var(--office-surface)] focus:outline-none"
          />
        </div>

        {/* SEVERITY FILTER */}

        <div className="relative">
          <select
            value={severityFilter}
            onChange={(e) => onSeverityChange(e.target.value)}
            aria-label="Filter by severity"
            className="h-10 min-w-36 cursor-pointer appearance-none rounded-[6px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] pl-3 pr-9 text-xs font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] focus:border-[var(--office-primary)] focus:outline-none"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="moderate">Moderate</option>
            <option value="low">Low</option>
          </select>

          <ChevronDown
            size={15}
            strokeWidth={1.8}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--office-text)]"
          />
        </div>

        {/* BARANGAY FILTER */}

        <div className="relative">
          <select
            value={barangayFilter}
            onChange={(e) => onBarangayChange(e.target.value)}
            aria-label="Filter by barangay"
            className="h-10 min-w-44 cursor-pointer appearance-none rounded-[6px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] pl-3 pr-9 text-xs font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] focus:border-[var(--office-primary)] focus:outline-none"
          >
            <option value="all">All Barangays</option>

            {barangayOptions.map((brgy) => (
              <option key={brgy} value={brgy}>
                {brgy}
              </option>
            ))}
          </select>

          <ChevronDown
            size={15}
            strokeWidth={1.8}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[color:var(--office-text)]"
          />
        </div>
      </div>
    </div>
  );
}
