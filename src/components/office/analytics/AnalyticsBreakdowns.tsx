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
      {/* Left: Top Affected Barangays */}
      <div className="overflow-hidden rounded-2xl border border-alisto-surface-border bg-white shadow-2xs lg:col-span-6">
        <div className="flex items-center justify-between border-b border-alisto-surface-border bg-alisto-surface px-5 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-alisto-earth">
              Geographic Concentration
            </p>
            <h2 className="font-display text-sm font-bold text-alisto-primary">
              Top Affected Barangays
            </h2>
          </div>
          <span className="text-[11px] font-medium text-alisto-muted">
            Click row to filter
          </span>
        </div>

        {barangayHotspots.length === 0 ? (
          <div className="p-8 text-center text-xs text-alisto-muted">
            No barangay reports recorded in this scope.
          </div>
        ) : (
          <div className="divide-y divide-alisto-border">
            {barangayHotspots.map((row, idx) => {
              const isSelected =
                selectedBarangay.toLowerCase() === row.barangay.toLowerCase();

              return (
                <button
                  key={row.barangay}
                  type="button"
                  onClick={() =>
                    onSelectBarangay(isSelected ? "all" : row.barangay)
                  }
                  className={`flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition ${
                    isSelected
                      ? "bg-alisto-pill-bg/75"
                      : "hover:bg-alisto-cream"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-alisto-terracotta">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate text-xs font-bold text-alisto-text">
                        {row.displayLabel}
                      </span>
                      {row.hasActiveWarning && (
                        <span className="text-[11px] font-semibold text-alisto-success">
                          • Warned
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate pl-6 text-[11px] text-alisto-muted">
                      {row.topThreat}
                      {row.criticalCount > 0
                        ? ` • ${row.criticalCount} critical`
                        : ""}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-sm font-bold text-alisto-primary tabular-nums">
                      {row.totalReports}
                    </span>
                    <p className="text-[10px] text-alisto-muted">
                      {row.activeCount} active
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Right: Commodity Vulnerability Summary */}
      <div className="overflow-hidden rounded-2xl border border-alisto-surface-border bg-white shadow-2xs lg:col-span-6">
        <div className="flex items-center justify-between border-b border-alisto-surface-border bg-alisto-surface px-5 py-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-alisto-earth">
              Commodity Impact
            </p>
            <h2 className="font-display text-sm font-bold text-alisto-primary">
              Crop Vulnerability Summary
            </h2>
          </div>
          <span className="text-[11px] font-medium text-alisto-muted">
            Click row to filter
          </span>
        </div>

        {cropVulnerabilities.length === 0 ? (
          <div className="p-8 text-center text-xs text-alisto-muted">
            No crop vulnerability records in this scope.
          </div>
        ) : (
          <div className="divide-y divide-alisto-border">
            {cropVulnerabilities.map((row) => {
              const isSelected =
                selectedCrop.toLowerCase() === row.crop.toLowerCase();

              return (
                <button
                  key={row.crop}
                  type="button"
                  onClick={() => onSelectCrop(isSelected ? "all" : row.crop)}
                  className={`flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition ${
                    isSelected
                      ? "bg-alisto-pill-bg/75"
                      : "hover:bg-alisto-cream"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-xs font-bold text-alisto-text">
                        {row.crop}
                      </span>
                      {row.criticalCount > 0 && (
                        <span className="text-[11px] font-semibold text-alisto-danger">
                          • {row.criticalCount} critical
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-alisto-muted">
                      Primary threat: {row.primaryThreat} (
                      {row.primaryThreatCount})
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-mono text-sm font-bold text-alisto-primary tabular-nums">
                      {row.totalReports}
                    </span>
                    <p className="font-mono text-[10px] text-alisto-muted">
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