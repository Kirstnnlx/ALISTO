import type {
  BarangayHotspot,
  CropVulnerabilityRow,
} from "../../../lib/services/office/analytics";

export interface AnalyticsBreakdownsProps {
  barangayHotspots: BarangayHotspot[];
  cropVulnerabilities: CropVulnerabilityRow[];
  selectedBarangay: string;
  selectedCrop: string;
  onSelectBarangay: (barangay: string) => void;
  onSelectCrop: (crop: string) => void;
}

/* =========================================
   SHARED PANEL STYLING
========================================= */

const panelClass =
  "min-w-0 overflow-hidden rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] lg:col-span-6";

const headerClass =
  "flex items-center justify-between gap-3 border-b border-[var(--office-border-strong)] px-5 py-3";

const headerStyle = {
  backgroundColor: "color-mix(in srgb, #24343D 83%, var(--office-text) 17%)",
  borderBottomColor:
    "color-mix(in srgb, var(--office-border-strong) 70%, var(--office-text) 30%)",
};

const sectionLabelClass =
  "text-[10px] font-bold uppercase tracking-wider text-[#D1DDE2]";

const sectionTitleClass =
  "font-display text-sm font-extrabold tracking-tight text-white";

const headerHintClass = "shrink-0 text-[11px] font-medium text-[#D1DDE2]";

const rowClass =
  "flex w-full cursor-pointer items-center justify-between gap-4 rounded-none border-0 px-5 py-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--office-primary)]";

/* =========================================
   ALTERNATING ROW BACKGROUNDS
========================================= */

function getRowBackground(
  index: number,
  isSelected: boolean,
  isHovered: boolean,
): string {
  if (isSelected) {
    return "var(--office-success-bg)";
  }

  if (isHovered) {
    return "color-mix(in srgb, var(--office-surface) 90%, var(--office-primary) 10%)";
  }

  return index % 2 === 0
    ? "var(--office-surface)"
    : "color-mix(in srgb, var(--office-surface) 95%, var(--office-text) 5%)";
}

/* =========================================
   ANALYTICS BREAKDOWNS
========================================= */

export default function AnalyticsBreakdowns({
  barangayHotspots,
  cropVulnerabilities,
  selectedBarangay,
  selectedCrop,
  onSelectBarangay,
  onSelectCrop,
}: AnalyticsBreakdownsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* =====================================
          LEFT: TOP AFFECTED BARANGAYS
      ===================================== */}

      <div className={panelClass}>
        {/* PANEL HEADER */}

        <div className={headerClass} style={headerStyle}>
          <div>
            <p className={sectionLabelClass}>Geographic Concentration</p>

            <h2 className={sectionTitleClass}>Top Affected Barangays</h2>
          </div>

          <span className={headerHintClass}>Click row to filter</span>
        </div>

        {/* EMPTY STATE */}

        {barangayHotspots.length === 0 ? (
          <div className="p-8 text-center text-xs text-[color:var(--office-text-secondary)]">
            No barangay reports recorded in this scope.
          </div>
        ) : (
          /* BARANGAY RANKINGS */

          <div className="divide-y divide-[var(--office-border)]">
            {barangayHotspots.map((row, idx) => {
              const isSelected =
                selectedBarangay.toLowerCase() === row.barangay.toLowerCase();

              return (
                <button
                  key={row.barangay}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelectBarangay(isSelected ? "all" : row.barangay)
                  }
                  className={rowClass}
                  style={{
                    backgroundColor: getRowBackground(idx, isSelected, false),
                  }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.backgroundColor =
                      getRowBackground(idx, isSelected, true);
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.backgroundColor =
                      getRowBackground(idx, isSelected, false);
                  }}
                >
                  {/* BARANGAY INFORMATION */}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {/* RANK NUMBER */}

                      <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[color:var(--office-text-secondary)]">
                        {String(idx + 1).padStart(2, "0")}
                      </span>

                      {/* BARANGAY NAME */}

                      <span className="truncate text-xs font-bold text-[color:var(--office-text)]">
                        {row.displayLabel}
                      </span>

                      {/* ACTIVE WARNING STATUS */}

                      {row.hasActiveWarning && (
                        <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[color:var(--office-success)]">
                          • Warned
                        </span>
                      )}
                    </div>

                    {/* PRIMARY THREAT & CRITICAL COUNT */}

                    <p className="mt-0.5 truncate pl-6 text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                      {row.topThreat}

                      {row.criticalCount > 0
                        ? ` • ${row.criticalCount} critical`
                        : ""}
                    </p>
                  </div>

                  {/* BARANGAY REPORT TOTALS */}

                  <div className="shrink-0 text-right">
                    <span className="font-mono text-sm font-bold tabular-nums text-[color:var(--office-text)]">
                      {row.totalReports}
                    </span>

                    <p className="text-[10px] font-medium text-[color:var(--office-text-secondary)]">
                      {row.activeCount} active
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* =====================================
          RIGHT: CROP VULNERABILITY SUMMARY
      ===================================== */}

      <div className={panelClass}>
        {/* PANEL HEADER */}

        <div className={headerClass} style={headerStyle}>
          <div>
            <p className={sectionLabelClass}>Commodity Impact</p>

            <h2 className={sectionTitleClass}>Crop Vulnerability Summary</h2>
          </div>

          <span className={headerHintClass}>Click row to filter</span>
        </div>

        {/* EMPTY STATE */}

        {cropVulnerabilities.length === 0 ? (
          <div className="p-8 text-center text-xs text-[color:var(--office-text-secondary)]">
            No crop vulnerability records in this scope.
          </div>
        ) : (
          /* CROP VULNERABILITY ROWS */

          <div className="divide-y divide-[var(--office-border)]">
            {cropVulnerabilities.map((row, idx) => {
              const isSelected =
                selectedCrop.toLowerCase() === row.crop.toLowerCase();

              return (
                <button
                  key={row.crop}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectCrop(isSelected ? "all" : row.crop)}
                  className={rowClass}
                  style={{
                    backgroundColor: getRowBackground(idx, isSelected, false),
                  }}
                  onMouseEnter={(event) => {
                    event.currentTarget.style.backgroundColor =
                      getRowBackground(idx, isSelected, true);
                  }}
                  onMouseLeave={(event) => {
                    event.currentTarget.style.backgroundColor =
                      getRowBackground(idx, isSelected, false);
                  }}
                >
                  {/* CROP INFORMATION */}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {/* CROP NAME */}

                      <span className="truncate text-xs font-bold text-[color:var(--office-text)]">
                        {row.crop}
                      </span>

                      {/* CRITICAL SEVERITY COUNT */}

                      {row.criticalCount > 0 && (
                        <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[color:var(--office-danger)]">
                          • {row.criticalCount} critical
                        </span>
                      )}
                    </div>

                    {/* PRIMARY THREAT */}

                    <p className="mt-0.5 truncate text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                      Primary threat: {row.primaryThreat} (
                      {row.primaryThreatCount})
                    </p>
                  </div>

                  {/* CROP REPORT TOTALS */}

                  <div className="shrink-0 text-right">
                    <span className="font-mono text-sm font-bold tabular-nums text-[color:var(--office-text)]">
                      {row.totalReports}
                    </span>

                    <p className="font-mono text-[10px] font-medium text-[color:var(--office-text-secondary)]">
                      {row.sharePercent}% share
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
