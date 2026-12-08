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

  /* =========================================
     SPATIAL OUTBREAK CLUSTERS
  ========================================= */

  const spatialClusters = useMemo(() => {
    const valid = reports.filter((r) => r.status.toLowerCase() !== "rejected");

    return buildSpatialOutbreakClusters(valid, 1500);
  }, [reports]);

  /* =========================================
     ANALYTICS SUMMARY
  ========================================= */

  const summary = useMemo(
    () =>
      computeAnalyticsSummary({
        allReports: reports,
        filters,
        spatialClusters,
        bulletins,
      }),
    [reports, filters, spatialClusters, bulletins],
  );

  /* =========================================
     CSV EXPORT
  ========================================= */

  const handleExportCsv = () => {
    exportAnalyticsCsv(reports, filters);
  };

  /* =========================================
     PRINT ANALYTICS SUMMARY
  ========================================= */

  const handlePrintBrief = () => {
    document.body.dataset.analyticsPrint = "true";

    const cleanup = () => {
      delete document.body.dataset.analyticsPrint;

      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);

    window.print();
  };

  /* =========================================
     LOADING STATE
  ========================================= */

  if (loading && reports.length === 0) {
    return (
      <div role="status" className="animate-pulse space-y-4 print:hidden">
        <span className="sr-only">Loading analytics</span>

        <div className="h-24 rounded-[10px] bg-[var(--office-surface-subtle)]" />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 rounded-[10px] bg-[var(--office-surface-subtle)]"
            />
          ))}
        </div>

        <div className="h-72 rounded-[10px] bg-[var(--office-surface-subtle)]" />
      </div>
    );
  }

  return (
    <>
      {/* =====================================
          ON-SCREEN ANALYTICS DASHBOARD
      ===================================== */}

      <div className="space-y-4 print:hidden">
        {/* HEADER & FILTER CONTROLS */}

        <AnalyticsFilterBar
          filters={filters}
          availableBarangays={summary.availableBarangays}
          availableCrops={summary.availableCrops}
          totalValidReports={summary.totalValidReports}
          onChangeFilters={setFilters}
          onExportCsv={handleExportCsv}
          onPrintBrief={handlePrintBrief}
        />

        {/* ===================================
            ERROR MESSAGE
        =================================== */}

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[var(--office-danger)] bg-[var(--office-danger-bg)] px-4 py-3 text-xs font-medium text-[color:var(--office-danger)]"
          >
            {error}
          </div>
        )}

        {/* ===================================
            UNWARNED OUTBREAK NOTICE
        =================================== */}

        {summary.unwarnedClusters.length > 0 && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border px-4 py-3 text-xs text-[color:var(--office-text)]"
            style={{
              backgroundColor:
                "color-mix(in srgb, var(--office-surface) 75%, #FFD76B 25%)",

              borderColor:
                "color-mix(in srgb, var(--office-border-strong) 55%, #C5A252 45%)",
            }}
          >
            {/* WARNING ICON & OUTBREAK DETAILS */}

            <div className="flex items-center gap-2.5">
              <AlertTriangle
                size={18}
                strokeWidth={2}
                className="shrink-0 text-[color:var(--office-danger)]"
              />

              <p className="leading-relaxed text-[color:var(--office-text)]">
                <span className="font-bold">
                  {summary.unwarnedClusters.length} unwarned outbreak{" "}
                  {summary.unwarnedClusters.length === 1 ? "zone" : "zones"}:
                </span>{" "}
                {summary.unwarnedClusters[0].primaryThreat} in{" "}
                <span className="font-semibold">
                  {summary.unwarnedClusters[0].barangaySummary}
                </span>{" "}
                <span>({summary.unwarnedClusters[0].cropsSummary})</span>
              </p>
            </div>

            {/* DRAFT WARNING BUTTON */}

            {onDraftWarningForCluster && (
              <button
                type="button"
                onClick={() =>
                  onDraftWarningForCluster(summary.unwarnedClusters[0].cluster)
                }
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#A54B43] px-3.5 py-1.5 font-semibold text-white transition-colors hover:bg-[#8F4039]"
                style={{
                  fontSize: "11px",
                  lineHeight: "16px",
                }}
              >
                <span>Draft Warning</span>

                <ArrowRight size={13} strokeWidth={1.8} />
              </button>
            )}
          </div>
        )}

        {/* ===================================
            ANALYTICS KPI CARDS
        =================================== */}

        <AnalyticsKpiStrip kpis={summary.kpis} />

        {/* ===================================
            TREND CHART & VALIDATION PIPELINE
        =================================== */}

        <AnalyticsTrendAndPipeline
          trendBuckets={summary.trendBuckets}
          pipelineStages={summary.pipelineStages}
          topThreatName={summary.topThreatName}
          rejectedCount={summary.rejectedReportsCount}
        />

        {/* ===================================
            BARANGAY & CROP BREAKDOWNS
        =================================== */}

        <AnalyticsBreakdowns
          barangayHotspots={summary.barangayHotspots}
          cropVulnerabilities={summary.cropVulnerabilities}
          selectedBarangay={filters.barangay}
          selectedCrop={filters.crop}
          onSelectBarangay={(barangay) =>
            setFilters((prev) => ({
              ...prev,
              barangay,
            }))
          }
          onSelectCrop={(crop) =>
            setFilters((prev) => ({
              ...prev,
              crop,
            }))
          }
        />
      </div>

      {/* =====================================
          PRINT / PDF LAYOUT
      ===================================== */}

      <AnalyticsPrintBrief summary={summary} filters={filters} />
    </>
  );
}
