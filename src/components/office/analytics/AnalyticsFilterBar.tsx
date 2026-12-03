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

const DATE_OPTIONS: { value: AnalyticsDateRange; label: string }[] = [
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

export default function AnalyticsFilterBar({
  filters,
  availableBarangays,
  availableCrops,
  totalValidReports,
  onChangeFilters,
  onExportCsv,
  onPrintBrief,
}: AnalyticsFilterBarProps) {
  const hasScopeFilter =
    filters.barangay !== "all" || filters.crop !== "all";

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
      {/* Masthead */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-alisto-earth">
            OCVAS Batangas City • Surveillance Intelligence
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-alisto-primary sm:text-[26px]">
            Outbreak &amp; Field Response Analytics
          </h1>
          <p className="mt-1 text-sm text-alisto-muted">
            {scopeParts.join(" • ")}
          </p>
        </div>

        {/* Export & Print Controls */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-white px-3.5 py-2 text-xs font-semibold text-alisto-text shadow-2xs transition hover:border-alisto-terracotta/50 hover:bg-alisto-cream"
          >
            <Download size={14} className="text-alisto-muted" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={onPrintBrief}
            className="inline-flex items-center gap-1.5 rounded-xl bg-alisto-primary px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-alisto-plum"
          >
            <Printer size={14} />
            <span>Print Analytics Summary</span>
          </button>
        </div>
      </div>

      {/* Filter Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alisto-surface-border bg-white px-4 py-2.5 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-alisto-muted">
            Period
          </span>
          <div className="inline-flex rounded-xl border border-alisto-surface-border/80 bg-alisto-pill-bg/65 p-0.5">
            {DATE_OPTIONS.map((opt) => {
              const active = filters.dateRange === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, dateRange: opt.value })
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-white text-alisto-primary shadow-2xs"
                      : "text-alisto-muted hover:text-alisto-primary"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="hidden text-[11px] font-bold uppercase tracking-wider text-alisto-muted sm:inline">
            Scope
          </span>

          <select
            aria-label="Filter by Barangay"
            value={filters.barangay}
            onChange={(e) =>
              onChangeFilters({ ...filters, barangay: e.target.value })
            }
            className="rounded-xl border border-alisto-surface-border bg-alisto-surface px-3 py-1.5 text-xs font-medium text-alisto-text transition hover:border-alisto-terracotta/50 focus:border-alisto-primary focus:bg-white focus:outline-none"
          >
            <option value="all">All Barangays</option>
            {availableBarangays.map((brgy) => (
              <option key={brgy} value={brgy}>
                {formatBarangayLabel(brgy)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Commodity"
            value={filters.crop}
            onChange={(e) =>
              onChangeFilters({ ...filters, crop: e.target.value })
            }
            className="rounded-xl border border-alisto-surface-border bg-alisto-surface px-3 py-1.5 text-xs font-medium text-alisto-text transition hover:border-alisto-terracotta/50 focus:border-alisto-primary focus:bg-white focus:outline-none"
          >
            <option value="all">All Crops</option>
            {availableCrops.map((crop) => (
              <option key={crop} value={crop}>
                {crop}
              </option>
            ))}
          </select>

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
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-alisto-terracotta-dark transition hover:bg-alisto-pill-bg/60"
            >
              <X size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}