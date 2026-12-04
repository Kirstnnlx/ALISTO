import {
  AlertTriangle,
  ArrowUpRight,
  MapPin,
  Megaphone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

import type { OfficeReportItem } from "../../../lib/services/office/types";

import type {
  GeminiClusterInsight,
  SpatialOutbreakCluster,
} from "../../../lib/services/office/outbreakClustering";

import type { PlottedReport } from "../../../lib/services/office";

interface OutbreakSlideOverDrawersProps {
  activeCluster: SpatialOutbreakCluster | null;
  activeSelection: PlottedReport | null;
  aiInsights: Record<string, GeminiClusterInsight>;
  isAnalyzingClusters: boolean;
  onRunGeminiAnalysis: (clusterId: string) => void;
  onCloseCluster: () => void;
  onCloseSelection: () => void;
  onInspectReport: (report: OfficeReportItem) => void;
  onDraftWarningFromCluster?: (
    cluster: SpatialOutbreakCluster,
    insight?: GeminiClusterInsight,
  ) => void;
}

/* SHARED DRAWER STYLES */

const drawerClass =
  "absolute right-3 top-3 bottom-3 z-450 flex w-[calc(100%-24px)] max-w-[340px] flex-col overflow-hidden rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] shadow-lg text-[color:var(--office-text)]";

const headerClass =
  "shrink-0 border-b border-[var(--office-border-strong)] px-3.5 py-3";

const closeButtonClass =
  "inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)]";

const sectionLabelClass =
  "text-[10px] font-bold uppercase tracking-wider text-[color:var(--office-text)]";

const primaryButtonClass =
  "inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#30755D] bg-[#30755D] px-3 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#28634F] disabled:cursor-not-allowed disabled:opacity-50";

const outbreakButtonClass =
  "inline-flex min-h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#A54B43] bg-[#A54B43] px-3 py-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#8F4039] disabled:cursor-not-allowed disabled:opacity-50";

const headerBackground =
  "color-mix(in srgb, var(--office-surface) 75%, var(--office-primary) 25%)";

/* SEVERITY STYLING */

function getSeverityClass(severity: string) {
  const normalized = severity.toLowerCase();

  if (["critical", "high"].includes(normalized)) {
    return "border-[var(--office-danger)] bg-[var(--office-danger-bg)] text-[color:var(--office-danger)]";
  }

  if (normalized === "low") {
    return "border-[var(--office-success)] bg-[var(--office-success-bg)] text-[color:var(--office-success)]";
  }

  return "border-[var(--office-warning)] bg-[var(--office-warning-bg)] text-[color:var(--office-warning)]";
}

export default function OutbreakSlideOverDrawers({
  activeCluster,
  activeSelection,
  aiInsights,
  isAnalyzingClusters,
  onRunGeminiAnalysis,
  onCloseCluster,
  onCloseSelection,
  onInspectReport,
  onDraftWarningFromCluster,
}: OutbreakSlideOverDrawersProps) {
  /* =========================================
     CLUSTER DETAILS DRAWER
  ========================================= */

  if (activeCluster && !activeSelection) {
    const insight = aiInsights[activeCluster.id];

    const bufferKm = (
      (insight?.recommendedBufferMeters ??
        activeCluster.recommendedBufferMeters) / 1000
    ).toFixed(2);

    return (
      <aside aria-label="Outbreak cluster details" className={drawerClass}>
        {/* FIXED DRAWER HEADER */}

        <div
          className={headerClass}
          style={{
            backgroundColor: headerBackground,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[color:var(--office-text)]">
              <ShieldAlert
                size={14}
                strokeWidth={1.8}
                className="text-[color:var(--office-danger)]"
              />
              Spatial Outbreak Cluster
            </span>

            <button
              type="button"
              onClick={onCloseCluster}
              aria-label="Close cluster intelligence"
              className={closeButtonClass}
            >
              <X size={15} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* SCROLLABLE DRAWER CONTENT */}

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* CLUSTER TITLE */}

          <div>
            <h2 className="font-display text-[17px] font-extrabold leading-snug tracking-tight text-[color:var(--office-text)]">
              {insight?.threatTitle ||
                `${activeCluster.barangays.join(", ")} Zone`}
            </h2>

            <div className="mt-1 flex items-start gap-1.5 text-[11px] font-medium text-[color:var(--office-text-secondary)]">
              <MapPin
                size={12}
                strokeWidth={1.8}
                className="mt-0.5 shrink-0 text-[color:var(--office-primary)]"
              />

              <span>{activeCluster.barangays.join(", ")}</span>
            </div>
          </div>

          {/* CLUSTER STATISTICS */}

          <div className="grid grid-cols-3 divide-x divide-[var(--office-border)] rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] py-2.5 text-center">
            <div className="px-1">
              <div className={sectionLabelClass}>Incidents</div>

              <div className="mt-1 font-display text-base font-extrabold leading-tight text-[color:var(--office-text)]">
                {activeCluster.reports.length}
              </div>
            </div>

            <div className="px-1">
              <div className={sectionLabelClass}>Buffer Zone</div>

              <div className="mt-1 font-display text-base font-extrabold leading-tight text-[color:var(--office-danger)]">
                {bufferKm}
                <span className="ml-0.5 text-[10px] font-semibold">km</span>
              </div>
            </div>

            <div className="px-1">
              <div className={sectionLabelClass}>Barangays</div>

              <div className="mt-1 font-display text-base font-extrabold leading-tight text-[color:var(--office-text)]">
                {activeCluster.barangays.length}
              </div>
            </div>
          </div>

          {/* EARLY WARNING ACTION */}

          {onDraftWarningFromCluster && (
            <button
              type="button"
              onClick={() => onDraftWarningFromCluster(activeCluster, insight)}
              className={outbreakButtonClass}
            >
              <Megaphone size={14} strokeWidth={1.8} />
              Draft Early Warning from Cluster
            </button>
          )}

          {/* GEMINI ANALYSIS */}

          <section className="overflow-hidden rounded-lg border border-[var(--office-primary)] shadow-sm">
            {/* SECTION HEADER */}

            <div
              className="border-b border-[var(--office-border)] px-3 py-3"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--office-surface) 85%, var(--office-primary) 15%)",
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <Sparkles
                    size={18}
                    strokeWidth={1.8}
                    className="shrink-0 text-[color:var(--office-primary)]"
                  />

                  <h3 className="text-[12px] font-bold leading-snug text-[color:var(--office-text)]">
                    Gemini Epidemiological Synthesis
                  </h3>
                </div>

                <span className="shrink-0 whitespace-nowrap rounded-[4px] bg-[#30755D] px-2 py-1 text-[10px] font-semibold text-white">
                  AI Diagnosis
                </span>
              </div>
            </div>

            {/* ANALYSIS CONTENT */}

            <div className="space-y-3 bg-[var(--office-surface)] p-3">
              {insight ? (
                <>
                  {/* AI SUMMARY */}

                  <div className="rounded-md border border-[var(--office-border)] bg-[var(--office-surface-subtle)] p-2.5">
                    <p className="text-xs leading-relaxed text-[color:var(--office-text)]">
                      {insight.summary}
                    </p>
                  </div>

                  {/* AT-RISK BARANGAYS */}

                  {insight.atRiskNeighborBarangays.length > 0 && (
                    <div className="space-y-1.5">
                      <h4 className={sectionLabelClass}>
                        At-Risk Adjacent Barangays
                      </h4>

                      <div className="flex flex-wrap gap-1.5">
                        {insight.atRiskNeighborBarangays.map((brgy) => (
                          <span
                            key={brgy}
                            className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--office-warning)] bg-[var(--office-warning-bg)] px-1.5 py-1 text-[10px] font-semibold text-[color:var(--office-warning)]"
                          >
                            <AlertTriangle size={11} strokeWidth={1.8} />
                            {brgy}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* RECOMMENDED PROTOCOL */}

                  <div className="rounded-md border border-[var(--office-border)] border-l-[4px] border-l-[var(--office-primary)] bg-[var(--office-surface-subtle)] p-2.5">
                    <h4 className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--office-primary)]">
                      Recommended Field Protocol
                    </h4>

                    <p className="mt-1 text-[11px] font-medium leading-relaxed text-[color:var(--office-text)]">
                      {insight.fieldProtocol}
                    </p>
                  </div>

                  {/* AI REVIEW NOTICE */}

                  <div className="flex items-start gap-1.5 rounded-md border border-[var(--office-border)] bg-[var(--office-surface-subtle)] px-2.5 py-2 text-[10px] leading-relaxed text-[color:var(--office-text-secondary)]">
                    <ShieldAlert
                      size={12}
                      className="mt-0.5 shrink-0 text-[color:var(--office-primary)]"
                    />

                    <span>
                      AI-generated findings are subject to OCVAS and expert
                      review.
                    </span>
                  </div>
                </>
              ) : (
                <>
                  {/* NO ANALYSIS YET */}

                  <div className="rounded-md border border-[var(--office-border)] bg-[var(--office-surface-subtle)] p-2.5">
                    <p className="text-xs leading-relaxed text-[color:var(--office-text-secondary)]">
                      Detected{" "}
                      <strong className="text-[color:var(--office-text)]">
                        {activeCluster.reports.length} clustered cases
                      </strong>{" "}
                      affecting{" "}
                      <strong className="text-[color:var(--office-text)]">
                        {activeCluster.crops.join(", ") || "crops"}
                      </strong>{" "}
                      across{" "}
                      <strong className="text-[color:var(--office-text)]">
                        {activeCluster.barangays.join(", ")}
                      </strong>
                      . Generate an AI brief to assess possible outbreak risks
                      and recommended buffer zones.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRunGeminiAnalysis(activeCluster.id)}
                    disabled={isAnalyzingClusters}
                    className={primaryButtonClass}
                  >
                    <Sparkles
                      size={13}
                      className={isAnalyzingClusters ? "animate-pulse" : ""}
                    />

                    <span>
                      {isAnalyzingClusters
                        ? "Analyzing Cluster..."
                        : "Generate AI Epidemiology Brief"}
                    </span>
                  </button>
                </>
              )}
            </div>
          </section>

          {/* CLUSTERED CASE FILES */}

          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className={sectionLabelClass}>Clustered Case Files</h3>

              <span className="rounded border border-[var(--office-border-strong)] bg-[var(--office-surface-subtle)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[color:var(--office-text)]">
                {activeCluster.reports.length}
              </span>
            </div>

            <div className="space-y-1.5">
              {activeCluster.reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onInspectReport(rep)}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] px-2.5 py-2 text-left transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold leading-snug text-[color:var(--office-text)]">
                      {rep.crop_type} • Brgy. {rep.barangay}
                    </div>

                    <div className="mt-0.5 text-[10px] leading-snug text-[color:var(--office-text-secondary)]">
                      {rep.ai_classification || rep.category}
                    </div>
                  </div>

                  <ArrowUpRight
                    size={14}
                    strokeWidth={1.8}
                    className="shrink-0 text-[color:var(--office-primary)]"
                  />
                </button>
              ))}
            </div>
          </section>
        </div>
      </aside>
    );
  }

  /* =========================================
     INDIVIDUAL REPORT DETAILS DRAWER
  ========================================= */

  if (activeSelection) {
    const report = activeSelection.report;

    return (
      <aside aria-label="Individual report details" className={drawerClass}>
        {/* FIXED DRAWER HEADER */}

        <div
          className={headerClass}
          style={{
            backgroundColor: headerBackground,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[color:var(--office-text-secondary)]">
                Farmer Report
              </div>

              <span className="mt-0.5 block break-all font-mono text-[11px] font-bold text-[color:var(--office-text)]">
                {report.reference_code}
              </span>
            </div>

            <button
              type="button"
              onClick={onCloseSelection}
              aria-label="Close case preview"
              className={closeButtonClass}
            >
              <X size={15} strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* SCROLLABLE REPORT CONTENT */}

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* REPORT STATUS AND SEVERITY */}

          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center rounded-md border px-2 py-1 text-[10px] font-bold ${activeSelection.tier.badgeClass}`}
            >
              {activeSelection.tier.label}
            </span>

            <span
              className={`inline-flex items-center rounded-md border px-2 py-1 text-[10px] font-bold capitalize ${getSeverityClass(
                report.ai_severity,
              )}`}
            >
              {report.ai_severity} Severity
            </span>
          </div>

          {/* CROP AND LOCATION */}

          <div>
            <h2 className="font-display text-[17px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
              {report.crop_type}
            </h2>

            <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[color:var(--office-text)]">
              <MapPin
                size={14}
                strokeWidth={1.8}
                className="shrink-0 text-[color:var(--office-primary)]"
              />
              Brgy. {report.barangay}
            </div>

            <p className="mt-1.5 font-mono text-[10px] leading-relaxed text-[color:var(--office-text-secondary)]">
              {Math.abs(activeSelection.plotLat).toFixed(4)}°{" "}
              {activeSelection.plotLat >= 0 ? "N" : "S"}
              {", "}
              {Math.abs(activeSelection.plotLng).toFixed(4)}°{" "}
              {activeSelection.plotLng >= 0 ? "E" : "W"}
            </p>

            {!activeSelection.hasExactGps && (
              <p className="mt-0.5 text-[10px] text-[color:var(--office-text-secondary)]">
                Approximate location — Barangay Centroid
              </p>
            )}
          </div>

          {/* DIVIDER */}

          <div className="h-px bg-[var(--office-border)]" />

          {/* DIAGNOSIS SECTION */}

          <section className="overflow-hidden rounded-lg border border-[var(--office-border-strong)]">
            <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-[var(--office-border)] bg-[var(--office-surface-subtle)] px-3 py-2">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[color:var(--office-text)]">
                {report.severity_confirmed ? (
                  <ShieldCheck
                    size={14}
                    strokeWidth={1.8}
                    className="text-[color:var(--office-success)]"
                  />
                ) : (
                  <Sparkles
                    size={14}
                    strokeWidth={1.8}
                    className="text-[color:var(--office-primary)]"
                  />
                )}

                {report.severity_confirmed
                  ? "OCVAS Verified Diagnosis"
                  : "Gemini Preliminary Diagnosis"}
              </div>

              {typeof report.ai_confidence === "number" && (
                <span className="font-mono text-[10px] font-semibold text-[color:var(--office-text-secondary)]">
                  {Math.round(report.ai_confidence)}% AI conf.
                </span>
              )}
            </div>

            <div className="space-y-2 p-3">
              <p className="text-xs font-bold leading-snug text-[color:var(--office-text)]">
                {report.ai_classification || report.category}
              </p>

              <p className="text-xs leading-relaxed text-[color:var(--office-text-secondary)]">
                {report.ai_rationale || report.description}
              </p>

              {!report.severity_confirmed && (
                <div className="flex items-center gap-1.5 rounded border border-[var(--office-warning)] bg-[var(--office-warning-bg)] px-2 py-1.5 text-[10px] font-medium text-[color:var(--office-warning)]">
                  <AlertTriangle size={12} className="shrink-0" />
                  AI assessment — pending verification
                </div>
              )}
            </div>
          </section>

          {/* DATA PRIVACY NOTICE */}

          <div className="flex items-start gap-2 rounded-md border border-[var(--office-border)] bg-[var(--office-surface-subtle)] p-2.5">
            <ShieldCheck
              size={15}
              strokeWidth={1.8}
              className="mt-0.5 shrink-0 text-[color:var(--office-primary)]"
            />

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--office-text)]">
                RA 10173 Masked
              </div>

              <p className="mt-0.5 text-[11px] leading-relaxed text-[color:var(--office-text-secondary)]">
                Farmer identity and contact details are hidden on the map view.
              </p>
            </div>
          </div>
        </div>

        {/* FIXED FOOTER ACTION */}

        <div className="shrink-0 border-t border-[var(--office-border)] bg-[var(--office-surface-subtle)] p-3">
          <button
            type="button"
            onClick={() => onInspectReport(report)}
            className={primaryButtonClass}
          >
            Inspect Full Case File
            <ArrowUpRight size={14} strokeWidth={1.8} />
          </button>
        </div>
      </aside>
    );
  }

  return null;
}
