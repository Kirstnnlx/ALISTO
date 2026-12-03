import {
  formatBarangayLabel,
  type AnalyticsFilterState,
  type AnalyticsSummary,
} from "../../../lib/services/office/analytics";

export interface AnalyticsPrintBriefProps {
  summary: AnalyticsSummary;
  filters: AnalyticsFilterState;
}

const RANGE_LABELS: Record<AnalyticsFilterState["dateRange"], string> = {
  "7d": "LAST 7 DAYS",
  "30d": "LAST 30 DAYS",
  "90d": "LAST 90 DAYS",
  all: "ALL RECORDED HISTORY",
};

export default function AnalyticsPrintBrief({
  summary,
  filters,
}: AnalyticsPrintBriefProps) {
  const generatedText = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date());

  const barangayScope =
    filters.barangay === "all"
      ? "ALL BATANGAS CITY BARANGAYS"
      : formatBarangayLabel(filters.barangay).toUpperCase();

  const cropScope =
    filters.crop === "all" ? "ALL CROPS" : filters.crop.toUpperCase();

  return (
    <div className="hidden bg-white text-gray-900 print:block">
      {/* Official OCVAS Masthead (Exact Match to ALIS'TO Route Sheet) */}
      <header className="border-b-2 border-gray-950 pb-3">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-gray-500">
              REPUBLIC OF THE PHILIPPINES • CITY GOVERNMENT OF BATANGAS
            </p>
            <h1 className="mt-0.5 text-[18px] font-bold leading-tight tracking-tight text-gray-950">
              Office of the City Veterinary and Agricultural Services (OCVAS)
            </h1>
            <p className="mt-0.5 text-xs text-gray-600">
              ALIS&apos;TO Official Agricultural Surveillance &amp; Outbreak
              Intelligence Brief
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-xs font-extrabold uppercase tracking-wide text-gray-950">
              {summary.totalValidReports} VERIFIED{" "}
              {summary.totalValidReports === 1 ? "CASE" : "CASES"}
            </p>
            <p className="mt-0.5 text-[10px] text-gray-500">
              Generated: {generatedText}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-gray-800">
              Active Unresolved: {summary.kpis.activeUnresolved.displayValue} •
              Unwarned Zones: {summary.kpis.unwarnedZones.displayValue}
            </p>
          </div>
        </div>
      </header>

      {/* Group Card 1: Operational Response Indicators */}
      <section className="mt-4 overflow-hidden rounded-xl border border-gray-300">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
          <span>
            REPORTING SCOPE —{" "}
            <strong className="font-bold text-gray-900">
              {RANGE_LABELS[filters.dateRange]} • {barangayScope}
            </strong>
          </span>
          <span className="normal-case font-semibold text-gray-700">
            {cropScope}
          </span>
        </div>

        <div className="grid grid-cols-4 divide-x divide-gray-200 px-4 py-3">
          <div className="pr-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
              ACTIVE UNRESOLVED
            </p>
            <p className="mt-0.5 text-xs font-bold text-gray-950">
              {summary.kpis.activeUnresolved.displayValue}{" "}
              {summary.kpis.activeUnresolved.displayValue === "1"
                ? "Case"
                : "Cases"}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
              {summary.kpis.activeUnresolved.deltaLabel}
            </p>
          </div>

          <div className="px-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
              AVERAGE RESPONSE TIME
            </p>
            <p className="mt-0.5 text-xs font-bold text-gray-950">
              {summary.kpis.avgTurnaroundHours.displayValue}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
              {summary.kpis.avgTurnaroundHours.deltaLabel}
            </p>
          </div>

          <div className="px-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
              10-DAY REVISIT RECOVERY
            </p>
            <p className="mt-0.5 text-xs font-bold text-gray-950">
              {summary.kpis.revisitRecoveryRate.displayValue}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
              {summary.kpis.revisitRecoveryRate.deltaLabel}
            </p>
          </div>

          <div className="pl-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
              UNWARNED CLUSTERS (1.5 KM)
            </p>
            <p className="mt-0.5 text-xs font-bold text-gray-950">
              {summary.kpis.unwarnedZones.displayValue}{" "}
              {summary.kpis.unwarnedZones.displayValue === "1"
                ? "Zone"
                : "Zones"}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
              {summary.kpis.unwarnedZones.deltaLabel}
            </p>
          </div>
        </div>
      </section>

      {/* Group Card 2: Geographic Outbreak Hotspots (3-Column Route-Sheet Rows) */}
      <section className="mt-4 overflow-hidden rounded-xl border border-gray-300 break-inside-avoid">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
          <span>
            GEOGRAPHIC HOTSPOTS —{" "}
            <strong className="font-bold text-gray-900">
              AFFECTED BARANGAYS
            </strong>
          </span>
          <span className="normal-case font-semibold text-gray-700">
            {summary.barangayHotspots.length}{" "}
            {summary.barangayHotspots.length === 1 ? "Barangay" : "Barangays"}
          </span>
        </div>

        {summary.barangayHotspots.length === 0 ? (
          <p className="px-4 py-3 text-xs text-gray-500">
            No barangay incidents recorded for the selected scope.
          </p>
        ) : (
          <div className="divide-y divide-gray-200">
            {summary.barangayHotspots.map((row, idx) => (
              <div
                key={row.barangay}
                className="grid grid-cols-12 items-start px-4 py-2.5 text-xs"
              >
                {/* Column 1 */}
                <div className="col-span-4 pr-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    HOTSPOT #{idx + 1} • BARANGAY
                  </p>
                  <p className="mt-0.5 font-bold text-gray-950">
                    {row.displayLabel}
                  </p>
                  <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                    {row.totalReports}{" "}
                    {row.totalReports === 1 ? "Case" : "Cases"} •{" "}
                    {row.activeCount} Active
                  </p>
                </div>

                {/* Column 2 */}
                <div className="col-span-5 border-l border-gray-200 px-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    PRIMARY CLASSIFICATION &amp; SEVERITY
                  </p>
                  <p className="mt-0.5 font-bold text-gray-950">
                    {row.topThreat}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-600">
                    Critical Severity Cases: {row.criticalCount}
                  </p>
                </div>

                {/* Column 3 */}
                <div className="col-span-3 border-l border-gray-200 pl-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    ADVISORY &amp; SHARE
                  </p>
                  <p className="mt-0.5 font-semibold text-gray-900">
                    {row.hasActiveWarning
                      ? "Active Warning Issued"
                      : row.criticalCount > 0
                        ? "Alert Recommended"
                        : "Under Monitoring"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    Share: {row.sharePercent}% of total
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Group Card 3: Commodity Vulnerability Summary */}
      <section className="mt-4 overflow-hidden rounded-xl border border-gray-300 break-inside-avoid">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
          <span>
            COMMODITY IMPACT —{" "}
            <strong className="font-bold text-gray-900">
              VULNERABLE CROPS
            </strong>
          </span>
          <span className="normal-case font-semibold text-gray-700">
            {summary.cropVulnerabilities.length}{" "}
            {summary.cropVulnerabilities.length === 1 ? "Crop" : "Crops"}
          </span>
        </div>

        {summary.cropVulnerabilities.length === 0 ? (
          <p className="px-4 py-3 text-xs text-gray-500">
            No crop vulnerability data recorded for the selected scope.
          </p>
        ) : (
          <div className="divide-y divide-gray-200">
            {summary.cropVulnerabilities.map((row, idx) => (
              <div
                key={row.crop}
                className="grid grid-cols-12 items-start px-4 py-2.5 text-xs"
              >
                <div className="col-span-4 pr-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    COMMODITY #{idx + 1} • CROP
                  </p>
                  <p className="mt-0.5 font-bold text-gray-950">{row.crop}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                    {row.totalReports}{" "}
                    {row.totalReports === 1 ? "Report" : "Reports"} •{" "}
                    {row.sharePercent}% Share
                  </p>
                </div>

                <div className="col-span-5 border-l border-gray-200 px-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    DOMINANT PEST / DISEASE
                  </p>
                  <p className="mt-0.5 font-bold text-gray-950">
                    {row.primaryThreat}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-600">
                    {row.primaryThreatCount} matching{" "}
                    {row.primaryThreatCount === 1 ? "report" : "reports"}
                  </p>
                </div>

                <div className="col-span-3 border-l border-gray-200 pl-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                    SEVERITY &amp; PIPELINE
                  </p>
                  <p className="mt-0.5 font-semibold text-gray-900">
                    {row.criticalCount} Critical{" "}
                    {row.criticalCount === 1 ? "Case" : "Cases"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-gray-500">
                    {summary.pipelineStages
                      .map((s) => `${s.label.split(" ")[0]}: ${s.count}`)
                      .slice(0, 2)
                      .join(" • ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Group Card 4: Validation Pipeline Summary */}
      <section className="mt-4 overflow-hidden rounded-xl border border-gray-300 break-inside-avoid">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
          <span>
            VALIDATION PIPELINE —{" "}
            <strong className="font-bold text-gray-900">
              CASE RESOLUTION STATUS
            </strong>
          </span>
          <span className="normal-case font-semibold text-gray-700">
            {summary.totalValidReports + summary.rejectedReportsCount} Total
            Submissions
          </span>
        </div>

        <div className="grid grid-cols-5 divide-x divide-gray-200 px-4 py-2.5">
          {summary.pipelineStages.map((stage) => (
            <div key={stage.key} className="px-2.5 first:pl-0 last:pr-0">
              <p className="truncate text-[9px] font-bold uppercase tracking-wider text-gray-400">
                {stage.label}
              </p>
              <p className="mt-0.5 text-xs font-bold text-gray-950">
                {stage.count}{" "}
                <span className="font-normal text-gray-500">
                  ({stage.percent}%)
                </span>
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Official Signature Footer (Exact Match to Route Sheet) */}
      <footer className="mt-10 grid grid-cols-2 gap-12 pt-4 text-xs break-inside-avoid">
        <div>
          <div className="border-t border-gray-900 pt-1.5 font-bold uppercase text-gray-950">
            OCVAS SURVEILLANCE OFFICER
          </div>
          <p className="text-[11px] text-gray-500">
            Field Verification &amp; Intelligence Unit
          </p>
        </div>

        <div>
          <div className="border-t border-gray-900 pt-1.5 font-bold text-gray-950">
            OCVAS Supervising Agriculturist
          </div>
          <p className="text-[11px] text-gray-500">
            OCVAS Supervising Agriculturist
          </p>
        </div>
      </footer>
    </div>
  );
}