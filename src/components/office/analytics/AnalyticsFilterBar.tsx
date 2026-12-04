import { Download, Printer, X } from "lucide-react";

import {
  formatBarangayLabel,
  type AnalyticsDateRange,
  type AnalyticsFilterState,
} from "../../../lib/services/office/analytics";

export interface AnalyticsFilterBarProps {
  filters: AnalyticsFilterState;
  availableBarangays: string[];
  availableCrops: string[];
  totalValidReports: number;
  onChangeFilters: (next: AnalyticsFilterState) => void;
  onExportCsv: () => void;
  onPrintBrief: () => void;
}

const DATE_OPTIONS: {
  value: AnalyticsDateRange;
  label: string;
}[] = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
  { value: "all", label: "All" },
];

const RANGE_DISPLAY: Record<AnalyticsDateRange, string> = {
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
  all: "All Recorded History",
};

/* =========================================
   SHARED FILTER STYLING
========================================= */

const selectClass =
  "min-w-0 cursor-pointer rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-1.5 font-medium text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] focus:border-[var(--office-primary)] focus:outline-none";

const filterLabelClass =
  "text-[11px] font-bold uppercase tracking-wider text-[color:var(--office-text-secondary)]";

/* =========================================
   ANALYTICS FILTER BAR
========================================= */

export default function AnalyticsFilterBar({
  filters,
  availableBarangays,
  availableCrops,
  totalValidReports,
  onChangeFilters,
  onExportCsv,
  onPrintBrief,
}: AnalyticsFilterBarProps) {
  const hasScopeFilter = filters.barangay !== "all" || filters.crop !== "all";

  const scopeParts = [
    `${totalValidReports} verified & active ${
      totalValidReports === 1 ? "record" : "records"
    }`,

    RANGE_DISPLAY[filters.dateRange],

    filters.barangay === "all"
      ? "All Barangays"
      : formatBarangayLabel(filters.barangay),

    filters.crop === "all" ? "All Crops" : filters.crop,
  ];

  return (
    <div className="space-y-4">
      {/* =====================================
          ANALYTICS MASTHEAD
      ===================================== */}

      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--office-border)] pb-3">
        <div>
          {/* OFFICE IDENTIFIER */}

          <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[color:var(--office-text-secondary)]">
            OCVAS Batangas City • Surveillance Intelligence
          </p>

          {/* PAGE TITLE */}

          <h1 className="mt-1 font-display text-[24px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
            Outbreak &amp; Field Response Analytics
          </h1>

          {/* CURRENT ANALYTICS SCOPE */}

          <p className="mt-0.5 text-[12px] leading-normal text-[color:var(--office-text-secondary)]">
            {scopeParts.join(" • ")}
          </p>
        </div>

        {/* ===================================
            EXPORT & PRINT CONTROLS
        =================================== */}

        <div className="flex flex-wrap items-center gap-2">
          {/* EXPORT CSV */}

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-3 py-1.5 font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)]"
            style={{
              fontSize: "12px",
              lineHeight: "18px",
            }}
          >
            <Download
              size={14}
              strokeWidth={1.8}
              className="shrink-0 text-[color:var(--office-text-secondary)]"
            />

            <span>Export CSV</span>
          </button>

          {/* PRINT ANALYTICS SUMMARY */}

          <button
            type="button"
            onClick={onPrintBrief}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#A54B43] px-3.5 py-1.5 font-semibold text-white transition-colors hover:bg-[#8F4039]"
            style={{
              fontSize: "12px",
              lineHeight: "18px",
            }}
          >
            <Printer size={14} strokeWidth={1.8} className="shrink-0" />

            <span>Print Analytics Summary</span>
          </button>
        </div>
      </div>

      {/* =====================================
          FILTER CONTROL BAR
      ===================================== */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-4 py-2.5">
        {/* ===================================
            PERIOD FILTER
        =================================== */}

        <div className="flex items-center gap-2.5">
          <span className={filterLabelClass}>Period</span>

          <div
            className="inline-flex items-center gap-0.5 rounded-md border border-[var(--office-border)] p-0.5"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--office-surface) 90%, var(--office-text) 10%)",
            }}
          >
            {DATE_OPTIONS.map((opt) => {
              const active = filters.dateRange === opt.value;

              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChangeFilters({
                      ...filters,
                      dateRange: opt.value,
                    })
                  }
                  className={`inline-flex min-w-[38px] cursor-pointer items-center justify-center whitespace-nowrap rounded-[4px] px-2.5 py-1 font-semibold transition-colors ${
                    active
                      ? "bg-[#24343D] text-white"
                      : "bg-transparent text-[color:var(--office-text-secondary)] hover:bg-[var(--office-surface-hover)] hover:text-[color:var(--office-text)]"
                  }`}
                  style={{
                    fontSize: "11px",
                    lineHeight: "16px",
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ===================================
            SCOPE FILTERS
        =================================== */}

        <div className="flex flex-wrap items-center gap-2">
          <span className={`hidden sm:inline ${filterLabelClass}`}>Scope</span>

          {/* BARANGAY FILTER */}

          <select
            aria-label="Filter by Barangay"
            value={filters.barangay}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                barangay: e.target.value,
              })
            }
            className={selectClass}
            style={{
              fontSize: "12px",
              lineHeight: "18px",
            }}
          >
            <option value="all">All Barangays</option>

            {availableBarangays.map((brgy) => (
              <option key={brgy} value={brgy}>
                {formatBarangayLabel(brgy)}
              </option>
            ))}
          </select>

          {/* CROP FILTER */}

          <select
            aria-label="Filter by Commodity"
            value={filters.crop}
            onChange={(e) =>
              onChangeFilters({
                ...filters,
                crop: e.target.value,
              })
            }
            className={selectClass}
            style={{
              fontSize: "12px",
              lineHeight: "18px",
            }}
          >
            <option value="all">All Crops</option>

            {availableCrops.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>

          {/* CLEAR SCOPE FILTERS */}

          {hasScopeFilter && (
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  ...filters,
                  barangay: "all",
                  crop: "all",
                })
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md bg-transparent px-2 py-1 font-semibold text-[color:var(--office-danger)] transition-colors hover:bg-[var(--office-danger-bg)]"
              style={{
                fontSize: "11px",
                lineHeight: "16px",
              }}
            >
              <X size={13} strokeWidth={1.8} />

              <span>Clear</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
