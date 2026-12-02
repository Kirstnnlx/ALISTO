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
  /** Optional handoff to pre-fill the Warnings & Articles composer from this outbreak cluster */
  onDraftWarningFromCluster?: (
    cluster: SpatialOutbreakCluster,
    insight?: GeminiClusterInsight
  ) => void;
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
  if (activeCluster && !activeSelection) {
    const insight = aiInsights[activeCluster.id];
    const bufferKm = (
      (insight?.recommendedBufferMeters ??
        activeCluster.recommendedBufferMeters) / 1000
    ).toFixed(2);

    return (
      <div className="absolute top-3.5 right-3.5 bottom-16 z-450 flex w-[calc(100%-28px)] max-w-sm flex-col justify-between overflow-y-auto rounded-2xl border border-alisto-surface-border bg-white/97 p-5 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-alisto-terracotta-dark">
                <ShieldAlert size={13} />
                Spatial Outbreak Cluster
              </span>
              <h2 className="mt-1 font-display text-lg font-bold leading-snug text-alisto-primary">
                {insight?.threatTitle ||
                  `${activeCluster.barangays.join(", ")} Zone`}
              </h2>
            </div>

            <button
              type="button"
              onClick={onCloseCluster}
              aria-label="Close cluster intelligence"
              className="rounded-lg border border-alisto-surface-border p-1.5 text-alisto-muted hover:text-alisto-primary"
            >
              <X size={15} />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-2.5 text-center">
            <div>
              <div className="text-[10px] font-bold uppercase text-alisto-muted">
                Incidents
              </div>
              <div className="font-display text-base font-bold text-alisto-primary">
                {activeCluster.reports.length}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-alisto-muted">
                Buffer Zone
              </div>
              <div className="font-display text-base font-bold text-alisto-terracotta-dark">
                {bufferKm} km
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-alisto-muted">
                Barangays
              </div>
              <div className="font-display text-base font-bold text-alisto-primary">
                {activeCluster.barangays.length}
              </div>
            </div>
          </div>

          {onDraftWarningFromCluster && (
            <button
              type="button"
              onClick={() => onDraftWarningFromCluster(activeCluster, insight)}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-alisto-terracotta-dark py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
            >
              <Megaphone size={14} />
              <span>Draft Early Warning from Cluster</span>
            </button>
          )}

          <div className="mt-3.5 rounded-xl border border-alisto-surface-border bg-[#F8F5F0] p-3.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-alisto-primary">
              <Sparkles size={14} className="text-alisto-terracotta-dark" />
              Gemini Epidemiological Synthesis
            </span>

            {insight ? (
              <div className="mt-2 space-y-2.5 text-xs">
                <p className="leading-relaxed text-alisto-text">
                  {insight.summary}
                </p>

                {insight.atRiskNeighborBarangays.length > 0 && (
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-alisto-muted">
                      At-Risk Adjacent Barangays
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {insight.atRiskNeighborBarangays.map((brgy) => (
                        <span
                          key={brgy}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-900"
                        >
                          <AlertTriangle size={10} />
                          {brgy}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rounded-lg border border-alisto-surface-border bg-white p-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-alisto-terracotta-dark">
                    Recommended Field Protocol
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium text-alisto-primary">
                    {insight.fieldProtocol}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-2 space-y-2.5">
                <p className="text-xs leading-relaxed text-alisto-muted">
                  Detected{" "}
                  <strong>{activeCluster.reports.length} clustered cases</strong>{" "}
                  affecting{" "}
                  <strong>{activeCluster.crops.join(", ") || "crops"}</strong>{" "}
                  across <strong>{activeCluster.barangays.join(", ")}</strong>.
                  Run Gemini to assess cross-barangay contagion and quarantine
                  buffer sizing.
                </p>
                <button
                  type="button"
                  onClick={() => onRunGeminiAnalysis(activeCluster.id)}
                  disabled={isAnalyzingClusters}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-alisto-primary py-2 text-xs font-bold text-white transition hover:opacity-95 disabled:opacity-50"
                >
                  <Sparkles size={13} />
                  <span>
                    {isAnalyzingClusters
                      ? "Synthesizing Cluster Telemetry..."
                      : "Generate AI Epidemiology Brief"}
                  </span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-3.5">
            <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-alisto-muted">
              Clustered Case Files ({activeCluster.reports.length})
            </div>
            <div className="space-y-1.5">
              {activeCluster.reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => onInspectReport(rep)}
                  className="flex w-full items-center justify-between rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-left transition hover:border-alisto-primary"
                >
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-xs font-bold text-alisto-primary">
                      {rep.crop_type} • Brgy. {rep.barangay}
                    </div>
                    <div className="truncate text-[11px] text-alisto-muted">
                      {rep.ai_classification || rep.category}
                    </div>
                  </div>
                  <ArrowUpRight
                    size={14}
                    className="shrink-0 text-alisto-muted"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activeSelection) {
    return (
      <div className="absolute top-3.5 right-3.5 bottom-16 z-450 flex w-[calc(100%-28px)] max-w-sm flex-col justify-between overflow-y-auto rounded-2xl border border-alisto-surface-border bg-white/97 p-5 shadow-xl backdrop-blur-md">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-bold text-alisto-muted">
                {activeSelection.report.reference_code}
              </span>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${activeSelection.tier.badgeClass}`}
                >
                  {activeSelection.tier.label}
                </span>
                <span className="rounded-full border border-alisto-surface-border bg-alisto-bubble-bg px-2.5 py-0.5 text-[11px] font-bold text-alisto-primary">
                  {activeSelection.report.ai_severity} Severity
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCloseSelection}
              aria-label="Close case preview"
              className="rounded-lg border border-alisto-surface-border p-1.5 text-alisto-muted hover:text-alisto-primary"
            >
              <X size={15} />
            </button>
          </div>

          <div className="mt-3.5 border-t border-alisto-surface-border pt-3.5">
            <h2 className="font-display text-lg font-bold text-alisto-primary">
              {activeSelection.report.crop_type}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-alisto-muted">
              <span className="inline-flex items-center gap-1 font-semibold text-alisto-text">
                <MapPin size={13} className="text-alisto-terracotta-dark" />
                Brgy. {activeSelection.report.barangay}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-alisto-muted">
              {activeSelection.plotLat.toFixed(4)}° N,{" "}
              {activeSelection.plotLng.toFixed(4)}° E{" "}
              {!activeSelection.hasExactGps && "(Barangay Centroid)"}
            </p>
          </div>

          <div className="mt-3.5 rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-alisto-primary">
              <span className="inline-flex items-center gap-1">
                <Sparkles size={13} className="text-alisto-terracotta-dark" />
                {activeSelection.report.severity_confirmed
                  ? "OCVAS Verified Diagnosis"
                  : "Gemini Preliminary Diagnosis"}
              </span>
              {typeof activeSelection.report.ai_confidence === "number" && (
                <span className="font-mono text-[10px] text-alisto-muted">
                  {Math.round(activeSelection.report.ai_confidence)}% conf.
                </span>
              )}
            </div>

            <p className="mt-1 text-xs font-bold text-alisto-terracotta-dark">
              {activeSelection.report.ai_classification ||
                activeSelection.report.category}
            </p>

            <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-alisto-text">
              {activeSelection.report.ai_rationale ||
                activeSelection.report.description}
            </p>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-xl border border-alisto-surface-border bg-[#F6F2EC] p-2.5 text-[11px] text-alisto-earth">
            <ShieldCheck
              size={14}
              className="mt-0.5 shrink-0 text-alisto-primary"
            />
            <span>
              <strong>RA 10173 Masked:</strong> Farmer identity and contact
              details are hidden on the public/command map view.
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onInspectReport(activeSelection.report)}
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-alisto-primary py-2.5 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
        >
          <span>Inspect Full Case File</span>
          <ArrowUpRight size={15} />
        </button>
      </div>
    );
  }

  return null;
}