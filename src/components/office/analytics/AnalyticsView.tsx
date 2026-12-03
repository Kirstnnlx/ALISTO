import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import type { OfficeReportItem } from "../../../lib/services/office/types";
import type { OcvasBulletin } from "../../../lib/services/office/bulletins";
import {
  buildSpatialOutbreakClusters,
  type SpatialOutbreakCluster,
} from "../../../lib/services/office/outbreakClustering";
import {
  computeAnalyticsSummary,
  exportAnalyticsCsv,
  type AnalyticsFilterState,
} from "../../../lib/services/office/analytics";
import AnalyticsFilterBar from "./AnalyticsFilterBar";
import AnalyticsKpiStrip from "./AnalyticsKpiStrip";
import AnalyticsTrendAndPipeline from "./AnalyticsTrendAndPipeline";
import AnalyticsBreakdowns from "./AnalyticsBreakdowns";
import AnalyticsPrintBrief from "./AnalyticsPrintBrief";

export interface AnalyticsViewProps {
  reports: OfficeReportItem[];
  bulletins: OcvasBulletin[];
  onDraftWarningForCluster?: (cluster: SpatialOutbreakCluster) => void;
  loading?: boolean;
  error?: string | null;
}

export default function AnalyticsView({
  reports,
  bulletins,
  onDraftWarningForCluster,
  loading = false,
  error = null,
}: AnalyticsViewProps) {
  const [filters, setFilters] = useState<AnalyticsFilterState>({
    dateRange: "30d",
    barangay: "all",
    crop: "all",
  });

  const spatialClusters = useMemo(() => {
    const valid = reports.filter((r) => r.status.toLowerCase() !== "rejected");
    return buildSpatialOutbreakClusters(valid, 1500);
  }, [reports]);

  const summary = useMemo(
    () =>
      computeAnalyticsSummary({
        allReports: reports,
        filters,
        spatialClusters,
        bulletins,
      }),
    [reports, filters, spatialClusters, bulletins]
  );

  const handleExportCsv = () => {
    exportAnalyticsCsv(reports, filters);
  };

  const handlePrintBrief = () => {
    document.body.dataset.analyticsPrint = "true";

    const cleanup = () => {
      delete document.body.dataset.analyticsPrint;
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
  };
  if (loading && reports.length === 0) {
    return (
      <div role="status" className="animate-pulse space-y-4 print:hidden">
        <span className="sr-only">Loading analytics</span>
        <div className="h-24 rounded-2xl bg-alisto-pill-bg/60" />
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-28 rounded-2xl bg-alisto-pill-bg/60" />
          ))}
        </div>
        <div className="h-72 rounded-2xl bg-alisto-pill-bg/60" />
      </div>
    );
  }

  return (
    <>
      {/* On-Screen Editorial Dashboard */}
      <div className="space-y-4 print:hidden">
        <AnalyticsFilterBar
          filters={filters}
          availableBarangays={summary.availableBarangays}
          availableCrops={summary.availableCrops}
          totalValidReports={summary.totalValidReports}
          onChangeFilters={setFilters}
          onExportCsv={handleExportCsv}
          onPrintBrief={handlePrintBrief}
        />

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-alisto-danger/25 bg-alisto-danger/10 px-4 py-3 text-xs font-medium text-alisto-danger"
          >
            {error}
          </div>
        )}

        {/* Calm Action Strip for Unwarned Outbreak Clusters */}
        {summary.unwarnedClusters.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-alisto-amber/40 bg-alisto-cream px-4 py-3 text-xs text-alisto-text shadow-2xs">
            <div className="flex items-center gap-2.5">
              <AlertTriangle
                size={15}
                className="shrink-0 text-alisto-terracotta-dark"
              />
              <p>
                <span className="font-bold text-alisto-primary">
                  {summary.unwarnedClusters.length} unwarned outbreak{" "}
                  {summary.unwarnedClusters.length === 1 ? "zone" : "zones"}:
                </span>{" "}
                {summary.unwarnedClusters[0].primaryThreat} in{" "}
                <span className="font-semibold text-alisto-text">
                  {summary.unwarnedClusters[0].barangaySummary}
                </span>{" "}
                <span className="text-alisto-muted">
                  ({summary.unwarnedClusters[0].cropsSummary})
                </span>
              </p>
            </div>

            {onDraftWarningForCluster && (
              <button
                type="button"
                onClick={() =>
                  onDraftWarningForCluster(summary.unwarnedClusters[0].cluster)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-alisto-primary px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-alisto-plum"
              >
                <span>Draft Warning</span>
                <ArrowRight size={12} />
              </button>
            )}
          </div>
        )}

        <AnalyticsKpiStrip kpis={summary.kpis} />

        <AnalyticsTrendAndPipeline
          trendBuckets={summary.trendBuckets}
          pipelineStages={summary.pipelineStages}
          topThreatName={summary.topThreatName}
          rejectedCount={summary.rejectedReportsCount}
        />

        <AnalyticsBreakdowns
          barangayHotspots={summary.barangayHotspots}
          cropVulnerabilities={summary.cropVulnerabilities}
          selectedBarangay={filters.barangay}
          selectedCrop={filters.crop}
          onSelectBarangay={(barangay) =>
            setFilters((prev) => ({ ...prev, barangay }))
          }
          onSelectCrop={(crop) => setFilters((prev) => ({ ...prev, crop }))}
        />
      </div>

      {/* Print / PDF Layout Matching the ALIS'TO Route Sheet */}
      <AnalyticsPrintBrief summary={summary} filters={filters} />
    </>
  );
}