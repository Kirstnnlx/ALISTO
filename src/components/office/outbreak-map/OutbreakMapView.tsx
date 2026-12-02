import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Activity, Clock, Compass, Crosshair, Sparkles, X } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import type { OfficeReportItem } from "../../../lib/services/office/types";
import { BATANGAS_CITY_CENTER, resolveBarangayCoords } from "../../../data/barangays";
import {
  analyzeClustersWithGemini,
  buildSpatialOutbreakClusters,
  fetchSavedClusterInsights,
  type GeminiClusterInsight,
  type SpatialOutbreakCluster,
} from "../../../lib/services/office/outbreakClustering";
import {
  classifyReportTacticalTier,
  createTacticalMarkerIcon,
  type MapLayerMode,
  type PlottedReport,
  type SurveillanceFilter,
} from "../../../lib/services/office";
import OutbreakMapControls from "./OutbreakMapControls";
import OutbreakSlideOverDrawers from "./OutbreakSlideOverDrawers";

interface OutbreakMapViewProps {
  reports: OfficeReportItem[];
  loading?: boolean;
  onSelectReportForDrawer: (report: OfficeReportItem) => void;
  onRefreshReports?: () => void;
  onSilentRefreshReports?: () => void;
  onDraftWarningFromCluster?: (
    cluster: SpatialOutbreakCluster,
    insight?: GeminiClusterInsight
  ) => void;
}

function formatRelativeAnalysisTime(isoTimestamp?: string | null): string | null {
  if (!isoTimestamp) return null;
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return null;

  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;

  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(parsed));
}

export default function OutbreakMapView({
  reports,
  loading = false,
  onSelectReportForDrawer,
  onRefreshReports,
  onSilentRefreshReports,
  onDraftWarningFromCluster,
}: OutbreakMapViewProps) {
  const [filterMode, setFilterMode] = useState<SurveillanceFilter>("all");
  const [cropFilter, setCropFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [layerMode, setLayerMode] = useState<MapLayerMode>("street");
  const [showClusterZones, setShowClusterZones] = useState<boolean>(true);

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(
    null
  );
  const [isLiveConnected, setIsLiveConnected] = useState<boolean>(false);

  const [aiInsights, setAiInsights] = useState<
    Record<string, GeminiClusterInsight>
  >({});
  const [isAnalyzingClusters, setIsAnalyzingClusters] =
    useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const clusterLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const backgroundRefresh = onSilentRefreshReports ?? onRefreshReports;
    if (!backgroundRefresh) return;

    const channel = supabase
      .channel("ocvas-outbreak-map-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "incident_reports" },
        () => backgroundRefresh()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "report_assessments" },
        () => backgroundRefresh()
      )
      .subscribe((status) => {
        setIsLiveConnected(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [onSilentRefreshReports, onRefreshReports]);

  const validReports = useMemo(() => {
    return reports.filter((r) => {
      const status = r.status.toLowerCase();
      const cls = (r.ai_classification ?? "").toLowerCase();
      if (status === "rejected") return false;
      if (cls.includes("unrelated") || cls.includes("invalid attachment")) {
        return false;
      }
      return true;
    });
  }, [reports]);

  const spatialClusters = useMemo(
    () => buildSpatialOutbreakClusters(validReports, 1500),
    [validReports]
  );

  useEffect(() => {
    if (spatialClusters.length === 0) return;

    let cancelled = false;
    const loadSavedInsights = async () => {
      const saved = await fetchSavedClusterInsights(spatialClusters);
      if (!cancelled && Object.keys(saved).length > 0) {
        setAiInsights((prev) => ({ ...prev, ...saved }));
      }
    };

    void loadSavedInsights();

    const insightsChannel = supabase
      .channel("ocvas-cluster-insights-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "outbreak_cluster_insights" },
        () => void loadSavedInsights()
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(insightsChannel);
    };
  }, [spatialClusters]);

  // Compute latest Gemini synthesis timestamp & check if any cluster received newer reports since then
  const geminiFreshness = useMemo(() => {
    let latestUpdatedIso: string | null = null;
    let latestUpdatedMs = 0;

    for (const c of spatialClusters) {
      const updated = aiInsights[c.id]?.updatedAt;
      if (!updated) continue;
      const ms = Date.parse(updated);
      if (!Number.isNaN(ms) && ms > latestUpdatedMs) {
        latestUpdatedMs = ms;
        latestUpdatedIso = updated;
      }
    }

    const activeInsight = selectedClusterId
      ? aiInsights[selectedClusterId]
      : null;
    const targetUpdatedIso = activeInsight?.updatedAt ?? latestUpdatedIso;
    const targetUpdatedMs = targetUpdatedIso ? Date.parse(targetUpdatedIso) : 0;

    const hasNewerReports =
      targetUpdatedMs > 0 &&
      spatialClusters.some((c) => {
        if (selectedClusterId && c.id !== selectedClusterId) return false;
        const cInsightUpdated = aiInsights[c.id]?.updatedAt;
        const threshold = cInsightUpdated
          ? Date.parse(cInsightUpdated)
          : targetUpdatedMs;
        return c.reports.some((r) => Date.parse(r.created_at) > threshold);
      });

    return {
      iso: targetUpdatedIso,
      label: formatRelativeAnalysisTime(targetUpdatedIso),
      hasNewerReports,
    };
  }, [spatialClusters, aiInsights, selectedClusterId]);

  const telemetry = useMemo(() => {
    let activeOutbreaks = 0;
    let pending = 0;
    const affectedBarangays = new Set<string>();

    for (const rep of validReports) {
      const tier = classifyReportTacticalTier(rep);
      if (tier.key === "outbreak") activeOutbreaks++;
      if (tier.key === "pending") pending++;
      if (tier.key !== "resolved" && rep.barangay) {
        affectedBarangays.add(rep.barangay);
      }
    }

    return {
      activeOutbreaks,
      clusterCount: spatialClusters.length,
      pending,
      affectedBarangayCount: affectedBarangays.size,
    };
  }, [validReports, spatialClusters.length]);

  const cropOptions = useMemo(() => {
    const crops = new Set<string>();
    validReports.forEach((r) => {
      if (r.crop_type && r.crop_type !== "Unspecified Crop") {
        crops.add(r.crop_type);
      }
    });
    return Array.from(crops).sort();
  }, [validReports]);

  const plottedReports: PlottedReport[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = validReports.filter((rep) => {
      const tier = classifyReportTacticalTier(rep);
      if (filterMode === "active_outbreak" && tier.key !== "outbreak") {
        return false;
      }
      if (filterMode === "in_field" && tier.key !== "in_field") {
        return false;
      }
      if (filterMode === "pending" && tier.key !== "pending") {
        return false;
      }
      if (filterMode === "resolved" && tier.key !== "resolved") {
        return false;
      }
      if (cropFilter !== "all" && rep.crop_type !== cropFilter) {
        return false;
      }
      if (q) {
        const haystack =
          `${rep.reference_code} ${rep.barangay} ${rep.crop_type} ${rep.category} ${rep.ai_classification ?? ""}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    const coordUsage = new Map<string, number>();

    return filtered.map((rep) => {
      const hasExactGps =
        typeof rep.latitude === "number" && typeof rep.longitude === "number";
      const [baseLat, baseLng] = hasExactGps
        ? [rep.latitude as number, rep.longitude as number]
        : resolveBarangayCoords(rep.barangay);

      const key = `${baseLat.toFixed(4)},${baseLng.toFixed(4)}`;
      const count = coordUsage.get(key) ?? 0;
      coordUsage.set(key, count + 1);

      let plotLat = baseLat;
      let plotLng = baseLng;
      if (count > 0) {
        const angle = (count * 2 * Math.PI) / 6;
        const radius = 0.0012 * Math.ceil(count / 6);
        plotLat = baseLat + Math.cos(angle) * radius;
        plotLng = baseLng + Math.sin(angle) * radius;
      }

      return {
        report: rep,
        tier: classifyReportTacticalTier(rep),
        plotLat,
        plotLng,
        hasExactGps,
      };
    });
  }, [validReports, filterMode, cropFilter, searchQuery]);

  const activeSelection = useMemo(() => {
    if (!selectedReportId) return null;
    return plottedReports.find((p) => p.report.id === selectedReportId) ?? null;
  }, [plottedReports, selectedReportId]);

  const activeCluster = useMemo(() => {
    if (!selectedClusterId) return null;
    return spatialClusters.find((c) => c.id === selectedClusterId) ?? null;
  }, [spatialClusters, selectedClusterId]);

  const handleRunGeminiClusterAnalysis = async (targetClusterId?: string) => {
    if (spatialClusters.length === 0) return;

    setIsAnalyzingClusters(true);
    setAiError(null);

    try {
      const results = await analyzeClustersWithGemini(spatialClusters);
      setAiInsights((prev) => ({ ...prev, ...results }));
      if (targetClusterId) {
        setSelectedReportId(null);
        setSelectedClusterId(targetClusterId);
      } else if (!selectedClusterId && spatialClusters[0]) {
        setSelectedReportId(null);
        setSelectedClusterId(spatialClusters[0].id);
      }
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : "Gemini cluster synthesis unavailable."
      );
    } finally {
      setIsAnalyzingClusters(false);
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: BATANGAS_CITY_CENTER,
      zoom: 12,
      zoomControl: false,
    });

    L.control.zoom({ position: "bottomleft" }).addTo(map);

    const baseLayer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxNativeZoom: 19,
        maxZoom: 19,
      }
    ).addTo(map);

    const clusterGroup = L.layerGroup().addTo(map);
    const markerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = baseLayer;
    clusterLayerRef.current = clusterGroup;
    markerLayerRef.current = markerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      clusterLayerRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const tileConfigs: Record<
      MapLayerMode,
      { url: string; attribution: string; maxNativeZoom: number }
    > = {
      street: {
        url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
        attribution: "&copy; OpenStreetMap contributors",
        maxNativeZoom: 19,
      },
      satellite: {
        url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        attribution: "&copy; Esri World Imagery",
        maxNativeZoom: 18,
      },
      topo: {
        url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
        attribution: "&copy; OpenTopoMap (CC-BY-SA)",
        maxNativeZoom: 17,
      },
    };

    const cfg = tileConfigs[layerMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxNativeZoom: cfg.maxNativeZoom,
      maxZoom: 19,
    }).addTo(map);
  }, [layerMode]);

  useEffect(() => {
    const map = mapRef.current;
    const clusterGroup = clusterLayerRef.current;
    if (!map || !clusterGroup) return;

    clusterGroup.clearLayers();
    if (!showClusterZones) return;

    spatialClusters.forEach((cluster) => {
      const insight = aiInsights[cluster.id];
      const bufferMeters =
        insight?.recommendedBufferMeters ?? cluster.recommendedBufferMeters;
      const isSelected = selectedClusterId === cluster.id;

      const strokeColor =
        cluster.severityLevel === "critical"
          ? "#DC2626"
          : cluster.severityLevel === "elevated"
            ? "#EA580C"
            : "#D97706";

      const zoneCircle = L.circle(cluster.centroid, {
        radius: bufferMeters,
        color: strokeColor,
        weight: isSelected ? 2.5 : 1.75,
        dashArray: isSelected ? undefined : "6 6",
        fillColor: strokeColor,
        fillOpacity: isSelected ? 0.18 : 0.09,
      });

      zoneCircle.bindTooltip(
        `<div style="font-family:inherit;padding:2px 4px;">
          <div style="font-size:10px;font-weight:800;color:${strokeColor};text-transform:uppercase;">
            ${insight ? "AI Epidemiological Zone" : "Spatial Outbreak Cluster"}
          </div>
          <div style="font-size:12px;font-weight:700;color:#2E221E;">
            ${insight?.threatTitle || cluster.barangays.join(" • ")}
          </div>
          <div style="font-size:11px;color:#6E5D56;">
            ${cluster.reports.length} active cases • ${(bufferMeters / 1000).toFixed(2)} km buffer
          </div>
        </div>`,
        { sticky: true }
      );

      zoneCircle.on("click", () => {
        setSelectedReportId(null);
        setSelectedClusterId(cluster.id);
        map.flyTo(cluster.centroid, 14, { duration: 0.7 });
      });

      zoneCircle.addTo(clusterGroup);
    });
  }, [spatialClusters, showClusterZones, aiInsights, selectedClusterId]);

  useEffect(() => {
    const map = mapRef.current;
    const group = markerLayerRef.current;
    if (!map || !group) return;

    group.clearLayers();

    plottedReports.forEach(({ report, tier, plotLat, plotLng }) => {
      const isSelected = selectedReportId === report.id;

      const marker = L.marker([plotLat, plotLng], {
        icon: createTacticalMarkerIcon(tier, isSelected),
        zIndexOffset: isSelected ? 1200 : tier.pulse ? 900 : 200,
      });

      marker.bindTooltip(
        `<div style="font-family:inherit;padding:2px 4px;">
          <div style="font-size:10px;font-weight:700;color:#6E5D56;text-transform:uppercase;">
            Brgy. ${report.barangay}
          </div>
          <div style="font-size:12px;font-weight:700;color:#2E221E;">
            ${report.crop_type}
          </div>
          <div style="font-size:11px;color:#8B4A3B;font-weight:600;">
            ${report.ai_classification || report.category}
          </div>
        </div>`,
        { direction: "top", offset: [0, -12] }
      );

      marker.on("click", () => {
        setSelectedClusterId(null);
        setSelectedReportId(report.id);
        map.flyTo([plotLat, plotLng], Math.max(map.getZoom(), 14), {
          duration: 0.65,
        });
      });

      marker.addTo(group);
    });
  }, [plottedReports, selectedReportId]);

  const handleFitAllMarkers = () => {
    const map = mapRef.current;
    if (!map) return;

    if (plottedReports.length === 0) {
      map.flyTo(BATANGAS_CITY_CENTER, 12, { duration: 0.6 });
      return;
    }

    const bounds = L.latLngBounds(
      plottedReports.map((p) => [p.plotLat, p.plotLng] as [number, number])
    );
    map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14 });
  };

  return (
    <div className="space-y-4">
      <OutbreakMapControls
        isLiveConnected={isLiveConnected}
        telemetry={telemetry}
        totalValidCount={validReports.length}
        filterMode={filterMode}
        onFilterModeChange={setFilterMode}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        cropFilter={cropFilter}
        onCropFilterChange={setCropFilter}
        cropOptions={cropOptions}
        showClusterZones={showClusterZones}
        onToggleClusterZones={() => setShowClusterZones((prev) => !prev)}
        layerMode={layerMode}
        onLayerModeChange={setLayerMode}
        onRefreshReports={onRefreshReports}
        refreshing={loading}
      />

      {aiError && (
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs text-amber-900">
          <span>
            <strong>AI Cluster Synthesis Notice:</strong> {aiError} (Haversine
            spatial zones remain active.)
          </span>
          <button
            type="button"
            onClick={() => setAiError(null)}
            className="text-amber-700 hover:text-amber-950"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Full-Width Surveillance Map Viewport */}
      <div className="relative h-145 w-full overflow-hidden rounded-2xl border border-alisto-surface-border bg-[#EFEAE1] shadow-sm">
        <div ref={mapContainerRef} className="z-0 h-full w-full" />

        {loading && (
          <div className="absolute inset-0 z-500 flex items-center justify-center bg-alisto-cream/75 backdrop-blur-xs">
            <div className="flex items-center gap-2 rounded-xl border border-alisto-surface-border bg-white px-4 py-2.5 text-xs font-semibold text-alisto-primary shadow-sm">
              <Activity size={15} className="animate-spin" />
              Synchronizing Batangas City coordinates...
            </div>
          </div>
        )}

        {/* Top-Left Floating Spatial Cluster & AI Epidemiology Bar */}
        {spatialClusters.length > 0 && (
          <div
            className={`absolute top-3.5 left-3.5 z-400 rounded-2xl border border-alisto-surface-border/90 bg-white/94 p-2.5 shadow-md backdrop-blur-md transition-all ${
              activeCluster || activeSelection
                ? "max-w-[calc(100%-28px)] lg:max-w-[calc(100%-425px)]"
                : "max-w-[calc(100%-150px)]"
            }`}
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-alisto-muted">
                <Compass size={12} className="text-alisto-terracotta-dark" />
                <span>Detected Spatial Clusters (1.5 km)</span>
              </div>

              <div className="flex items-center gap-2">
                {geminiFreshness.label && (
                  <span
                    title={
                      geminiFreshness.iso
                        ? `Last Gemini synthesis: ${new Date(geminiFreshness.iso).toLocaleString()}`
                        : undefined
                    }
                    className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      geminiFreshness.hasNewerReports
                        ? "bg-amber-100 text-amber-800"
                        : "bg-alisto-bubble-bg text-alisto-muted"
                    }`}
                  >
                    <Clock size={10} />
                    <span>
                      Analyzed {geminiFreshness.label}
                      {geminiFreshness.hasNewerReports
                        ? " • New reports added"
                        : ""}
                    </span>
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => void handleRunGeminiClusterAnalysis()}
                  disabled={isAnalyzingClusters}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-alisto-primary px-2 py-0.5 text-[10px] font-bold text-white transition hover:opacity-95 disabled:opacity-50"
                >
                  <Sparkles
                    size={11}
                    className={isAnalyzingClusters ? "animate-spin" : ""}
                  />
                  <span>
                    {isAnalyzingClusters
                      ? "Analyzing..."
                      : Object.keys(aiInsights).length > 0
                        ? "Refresh AI Brief"
                        : "Analyze with Gemini"}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {spatialClusters.map((cluster) => {
                const insight = aiInsights[cluster.id];
                const isSelected = selectedClusterId === cluster.id;
                const label =
                  insight?.threatTitle ||
                  (cluster.barangays.length > 1
                    ? `${cluster.barangays[0]} +${cluster.barangays.length - 1}`
                    : cluster.barangays[0]);

                const analyzedAgo = formatRelativeAnalysisTime(
                  insight?.updatedAt
                );

                return (
                  <button
                    key={cluster.id}
                    type="button"
                    title={
                      analyzedAgo
                        ? `${label} • Gemini analyzed ${analyzedAgo}`
                        : label
                    }
                    onClick={() => {
                      setSelectedReportId(null);
                      setSelectedClusterId(cluster.id);
                      setShowClusterZones(true);
                      mapRef.current?.flyTo(cluster.centroid, 14, {
                        duration: 0.7,
                      });
                    }}
                    className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                      isSelected
                        ? "border-alisto-primary bg-alisto-primary text-white"
                        : "border-alisto-surface-border bg-alisto-bubble-bg text-alisto-primary hover:border-alisto-primary"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        cluster.severityLevel === "critical"
                          ? "bg-red-600"
                          : "bg-orange-500"
                      }`}
                    />
                    <span className="max-w-57.5 truncate">{label}</span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.2 font-mono text-[10px] font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-white text-alisto-terracotta-dark"
                      }`}
                    >
                      {cluster.reports.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Top-Right Recenter / Fit Bounds Button */}
        <button
          type="button"
          onClick={handleFitAllMarkers}
          title="Fit all visible markers"
          className="absolute top-3.5 right-3.5 z-400 flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-white/95 px-3 py-2 text-xs font-semibold text-alisto-primary shadow-md backdrop-blur-md transition hover:border-alisto-primary"
        >
          <Crosshair size={14} />
          <span className="hidden sm:inline">Fit Bounds</span>
        </button>

        {/* Bottom-Right Floating Radar Legend */}
        <div className="absolute right-3.5 bottom-7 z-400 flex flex-wrap items-center gap-3.5 rounded-xl border border-alisto-surface-border bg-white/95 px-3.5 py-2 text-[11px] font-semibold text-alisto-text shadow-md backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
            </span>
            Verified / Critical Outbreak
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
            Field Dispatch
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            Pending Triage
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
            Resolved
          </span>
        </div>

        <OutbreakSlideOverDrawers
          activeCluster={activeCluster}
          activeSelection={activeSelection}
          aiInsights={aiInsights}
          isAnalyzingClusters={isAnalyzingClusters}
          onRunGeminiAnalysis={(id) => void handleRunGeminiClusterAnalysis(id)}
          onCloseCluster={() => setSelectedClusterId(null)}
          onCloseSelection={() => setSelectedReportId(null)}
          onInspectReport={onSelectReportForDrawer}
          onDraftWarningFromCluster={onDraftWarningFromCluster}
        />
      </div>
    </div>
  );
}