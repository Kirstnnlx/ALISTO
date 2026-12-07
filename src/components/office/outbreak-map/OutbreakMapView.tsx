import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
  Activity,
  Clock,
  Compass,
  Crosshair,
  Sparkles,
  X,
  ChevronDown,
  ChevronRight,
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import type { OfficeReportItem } from "../../../lib/services/office/types";

import {
  BATANGAS_CITY_CENTER,
  resolveBarangayCoords,
} from "../../../data/barangays";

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
  isValidSurveillanceReport,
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
    insight?: GeminiClusterInsight,
  ) => void;
}

function formatRelativeAnalysisTime(
  isoTimestamp?: string | null,
): string | null {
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

  const [clustersExpanded, setClustersExpanded] = useState(true);

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);

  const [selectedClusterId, setSelectedClusterId] = useState<string | null>(
    null,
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

  /* REALTIME REPORT UPDATES */

  useEffect(() => {
    const backgroundRefresh = onSilentRefreshReports ?? onRefreshReports;

    if (!backgroundRefresh) return;

    const channel = supabase
      .channel("ocvas-outbreak-map-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "incident_reports",
        },
        () => backgroundRefresh(),
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "report_assessments",
        },
        () => backgroundRefresh(),
      )
      .subscribe((status) => {
        setIsLiveConnected(status === "SUBSCRIBED");
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [onSilentRefreshReports, onRefreshReports]);

  /* VALID FARMER REPORTS */

  const validReports = useMemo(
    () => reports.filter(isValidSurveillanceReport),
    [reports],
  );

  /* FILTERED REPORTS (SHARED BY MARKERS & SPATIAL CLUSTERS) */

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return validReports.filter((rep) => {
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
  }, [validReports, filterMode, cropFilter, searchQuery]);

  /* SPATIAL OUTBREAK CLUSTERS */

  const spatialClusters = useMemo(
    () => buildSpatialOutbreakClusters(filteredReports, 1500),
    [filteredReports],
  );

  /* SAVED GEMINI INSIGHTS */

  useEffect(() => {
    if (spatialClusters.length === 0) return;

    let cancelled = false;

    const loadSavedInsights = async () => {
      const saved = await fetchSavedClusterInsights(spatialClusters);

      if (!cancelled && Object.keys(saved).length > 0) {
        setAiInsights((prev) => ({
          ...prev,
          ...saved,
        }));
      }
    };

    void loadSavedInsights();

    const insightsChannel = supabase
      .channel("ocvas-cluster-insights-live")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "outbreak_cluster_insights",
        },
        () => {
          if (!cancelled) {
            void loadSavedInsights();
          }
        },
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(insightsChannel);
    };
  }, [spatialClusters]);

  /* GEMINI ANALYSIS FRESHNESS */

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
      !Number.isNaN(targetUpdatedMs) &&
      targetUpdatedMs > 0 &&
      spatialClusters.some((c) => {
        if (selectedClusterId && c.id !== selectedClusterId) {
          return false;
        }

        const cInsightUpdated = aiInsights[c.id]?.updatedAt;

        const threshold = cInsightUpdated
          ? Date.parse(cInsightUpdated)
          : targetUpdatedMs;

        if (Number.isNaN(threshold) || threshold <= 0) return false;

        return c.reports.some((r) => {
          const createdMs = Date.parse(r.created_at);
          return !Number.isNaN(createdMs) && createdMs > threshold;
        });
      });

    return {
      iso: targetUpdatedIso,
      label: formatRelativeAnalysisTime(targetUpdatedIso),
      hasNewerReports,
    };
  }, [spatialClusters, aiInsights, selectedClusterId]);

  /* SURVEILLANCE TELEMETRY */

  const telemetry = useMemo(() => {
    let activeOutbreaks = 0;
    let pending = 0;

    const affectedBarangays = new Set<string>();

    for (const rep of validReports) {
      const tier = classifyReportTacticalTier(rep);

      if (tier.key === "outbreak") {
        activeOutbreaks++;
      }

      if (tier.key === "pending") {
        pending++;
      }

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

  /* CROP FILTER OPTIONS */

  const cropOptions = useMemo(() => {
    const crops = new Set<string>();

    validReports.forEach((r) => {
      if (r.crop_type && r.crop_type !== "Unspecified Crop") {
        crops.add(r.crop_type);
      }
    });

    return Array.from(crops).sort();
  }, [validReports]);

  /* PLOTTED MAP REPORTS */

  const plottedReports: PlottedReport[] = useMemo(() => {
    const coordUsage = new Map<string, number>();

    return filteredReports.map((rep) => {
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
  }, [filteredReports]);

  /* ACTIVE REPORT SELECTION */

  const activeSelection = useMemo(() => {
    if (!selectedReportId) return null;

    return plottedReports.find((p) => p.report.id === selectedReportId) ?? null;
  }, [plottedReports, selectedReportId]);

  /* ACTIVE CLUSTER SELECTION */

  const activeCluster = useMemo(() => {
    if (!selectedClusterId) return null;

    return spatialClusters.find((c) => c.id === selectedClusterId) ?? null;
  }, [spatialClusters, selectedClusterId]);

  /* GEMINI CLUSTER ANALYSIS */

  const handleRunGeminiClusterAnalysis = async (targetClusterId?: string) => {
    if (spatialClusters.length === 0) return;

    setIsAnalyzingClusters(true);
    setAiError(null);

    try {
      const results = await analyzeClustersWithGemini(spatialClusters);

      setAiInsights((prev) => ({
        ...prev,
        ...results,
      }));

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
          : "Gemini cluster synthesis unavailable.",
      );
    } finally {
      setIsAnalyzingClusters(false);
    }
  };

  /* INITIALIZE LEAFLET MAP WITH RESIZE OBSERVER */

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) {
      return;
    }

    const map = L.map(container, {
      center: BATANGAS_CITY_CENTER,
      zoom: 12,
      zoomControl: false,
    });

    L.control
      .zoom({
        position: "bottomleft",
      })
      .addTo(map);

    const baseLayer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        attribution: "&copy; OpenStreetMap contributors",
        maxNativeZoom: 19,
        maxZoom: 19,
      },
    ).addTo(map);

    const clusterGroup = L.layerGroup().addTo(map);

    const markerGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = baseLayer;
    clusterLayerRef.current = clusterGroup;
    markerLayerRef.current = markerGroup;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
      map.remove();

      mapRef.current = null;
      tileLayerRef.current = null;
      clusterLayerRef.current = null;
      markerLayerRef.current = null;
    };
  }, []);

  /* MAP LAYER SWITCHING */

  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const tileConfigs: Record<
      MapLayerMode,
      {
        url: string;
        attribution: string;
        maxNativeZoom: number;
      }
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

    const nextTileLayer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxNativeZoom: cfg.maxNativeZoom,
      maxZoom: 19,
    }).addTo(map);

    nextTileLayer.bringToBack();
    tileLayerRef.current = nextTileLayer;
  }, [layerMode]);

  /* OUTBREAK BUFFER ZONES */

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

          <div style="font-size:12px;font-weight:700;color:#24343D;">
            ${insight?.threatTitle || cluster.barangays.join(" • ")}
          </div>

          <div style="font-size:11px;color:#596B73;">
            ${cluster.reports.length} active cases •
            ${(bufferMeters / 1000).toFixed(2)} km buffer
          </div>
        </div>`,
        {
          sticky: true,
        },
      );

      zoneCircle.on("click", () => {
        setSelectedReportId(null);
        setSelectedClusterId(cluster.id);

        map.flyTo(cluster.centroid, 14, {
          duration: 0.7,
        });
      });

      zoneCircle.addTo(clusterGroup);
    });
  }, [spatialClusters, showClusterZones, aiInsights, selectedClusterId]);

  /* INDIVIDUAL REPORT MARKERS */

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
            <div style="font-size:10px;font-weight:700;color:#596B73;text-transform:uppercase;">
              Brgy. ${report.barangay}
            </div>

            <div style="font-size:12px;font-weight:700;color:#24343D;">
              ${report.crop_type}
            </div>

            <div style="font-size:11px;color:#30755D;font-weight:600;">
              ${report.ai_classification || report.category}
            </div>
          </div>`,
        {
          direction: "top",
          offset: [0, -12],
        },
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

  /* FIT ALL VISIBLE MARKERS */

  const handleFitAllMarkers = () => {
    const map = mapRef.current;

    if (!map) return;

    if (plottedReports.length === 0) {
      map.flyTo(BATANGAS_CITY_CENTER, 12, {
        duration: 0.6,
      });

      return;
    }

    const bounds = L.latLngBounds(
      plottedReports.map((p) => [p.plotLat, p.plotLng] as [number, number]),
    );

    map.fitBounds(bounds, {
      padding: [55, 55],
      maxZoom: 14,
    });
  };

  return (
    <div className="space-y-4">
      {/* PAGE HEADER AND MAP FILTERS */}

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

      {/* AI ERROR NOTICE */}

      {aiError && (
        <div className="flex items-center justify-between rounded-lg border border-(--office-warning) bg-(--office-warning-bg) px-3.5 py-2 text-xs text-(--office-warning)">
          <span>
            <strong>AI Cluster Synthesis Notice:</strong> {aiError} (Haversine
            spatial zones remain active.)
          </span>

          <button
            type="button"
            onClick={() => setAiError(null)}
            className="text-(--office-warning) hover:opacity-75"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* FULL-WIDTH MAP VIEWPORT */}

      <div className="relative isolate h-145 w-full overflow-hidden rounded-[10px] border border-(--office-border-strong) bg-(--office-surface-subtle) shadow-(--office-shadow-sm)">
        <div ref={mapContainerRef} className="z-0 h-full w-full" />

        {/* MAP LOADING STATE */}

        {loading && (
          <div className="absolute inset-0 z-500 flex items-center justify-center bg-(--office-surface)/75 backdrop-blur-xs">
            <div className="flex items-center gap-2 rounded-lg border border-(--office-border-strong) bg-(--office-surface) px-4 py-2.5 text-xs font-semibold text-(--office-text) shadow-sm">
              <Activity size={15} className="animate-spin" />
              Synchronizing Batangas City coordinates...
            </div>
          </div>
        )}

        {/* COMPACT FLOATING CLUSTER PANEL */}

        {spatialClusters.length > 0 && (
          <section
            aria-label="Detected spatial clusters"
            className={`absolute left-3 top-3 z-400 w-[320px] max-w-[calc(100%-100px)] overflow-hidden rounded-lg border border-(--office-border-strong) bg-(--office-surface) shadow-md ${
              activeCluster || activeSelection ? "hidden lg:block" : ""
            }`}
          >
            {/* COLLAPSIBLE PANEL HEADER */}

            <button
              type="button"
              aria-expanded={clustersExpanded}
              aria-controls="outbreak-cluster-list"
              onClick={() => setClustersExpanded((prev) => !prev)}
              className="flex w-full cursor-pointer items-center gap-2 border-b border-(--office-border) px-3 py-2 text-left text-(--office-text)"
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--office-surface) 75%, var(--office-primary) 25%)",
              }}
            >
              <Compass
                size={15}
                className="shrink-0 text-(--office-primary)"
              />

              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold">
                  Detected Spatial Clusters
                </div>

                <div className="text-[10px] font-medium">
                  {spatialClusters.length} clusters · 1.5 km
                </div>
              </div>

              <ChevronDown
                size={15}
                className={`shrink-0 transition-transform ${
                  clustersExpanded ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* EXPANDABLE CLUSTER CONTENT */}

            {clustersExpanded && (
              <div id="outbreak-cluster-list">
                {/* SCROLLABLE CLUSTER LIST */}

                <div className="max-h-[min(230px,35vh)] space-y-1.5 overflow-y-auto p-2">
                  {spatialClusters.map((cluster) => {
                    const insight = aiInsights[cluster.id];

                    const isSelected = selectedClusterId === cluster.id;

                    const label =
                      insight?.threatTitle ||
                      (cluster.barangays.length > 1
                        ? `${cluster.barangays[0]} +${cluster.barangays.length - 1}`
                        : cluster.barangays[0]);

                    const analyzedAgo = formatRelativeAnalysisTime(
                      insight?.updatedAt,
                    );

                    const accent =
                      cluster.severityLevel === "critical"
                        ? "#DC2626"
                        : cluster.severityLevel === "elevated"
                          ? "#EA580C"
                          : "#D97706";

                    return (
                      <button
                        key={cluster.id}
                        type="button"
                        aria-pressed={isSelected}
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
                        style={{
                          borderLeftColor: accent,
                        }}
                        className={`flex w-full cursor-pointer items-center gap-2 rounded-[5px] border border-l-[3px] px-2 py-1.5 text-left text-[11px] font-semibold transition-colors ${
                          isSelected
                            ? "border-(--office-primary) bg-(--office-primary-soft) text-(--office-text)"
                            : "border-(--office-border) bg-(--office-surface) text-(--office-text) hover:bg-(--office-surface-hover)"
                        }`}
                      >
                        {/* CLUSTER NAME */}

                        <span className="min-w-0 flex-1 wrap-break-word leading-snug">
                          {label}
                        </span>

                        {/* INCIDENT COUNT */}

                        <span className="shrink-0 rounded border border-(--office-border) bg-(--office-surface-subtle) px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                          {cluster.reports.length}
                        </span>

                        <ChevronRight
                          size={12}
                          className="shrink-0 text-(--office-primary)"
                        />
                      </button>
                    );
                  })}
                </div>

                {/* AI ANALYSIS FOOTER */}

                <div className="space-y-2 border-t border-(--office-border) bg-(--office-surface-subtle) p-2">
                  {geminiFreshness.label && (
                    <div
                      title={
                        geminiFreshness.iso
                          ? `Last Gemini synthesis: ${new Date(
                              geminiFreshness.iso,
                            ).toLocaleString()}`
                          : undefined
                      }
                      className={`flex items-center gap-1 text-[10px] font-medium ${
                        geminiFreshness.hasNewerReports
                          ? "text-(--office-warning)"
                          : "text-(--office-text-secondary)"
                      }`}
                    >
                      <Clock size={11} className="shrink-0" />

                      <span>
                        Analyzed {geminiFreshness.label}
                        {geminiFreshness.hasNewerReports
                          ? " • New reports added"
                          : ""}
                      </span>
                    </div>
                  )}

                  {/* REFRESH AI BRIEF */}

                  <button
                    type="button"
                    onClick={() => void handleRunGeminiClusterAnalysis()}
                    disabled={isAnalyzingClusters}
                    className="inline-flex min-h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[5px] border border-[#30755D] bg-[#30755D] px-2 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#28634F] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Sparkles
                      size={13}
                      className={isAnalyzingClusters ? "animate-spin" : ""}
                    />

                    {isAnalyzingClusters
                      ? "Analyzing..."
                      : Object.keys(aiInsights).length > 0
                        ? "Refresh AI Brief"
                        : "Analyze with Gemini"}
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* COMPACT FIT BOUNDS BUTTON */}

        <button
          type="button"
          onClick={handleFitAllMarkers}
          title="Fit all visible markers"
          className={`absolute right-3 top-3 z-400 items-center gap-1.5 rounded-md border border-(--office-border-strong) bg-(--office-surface) px-2.5 py-1.5 text-[11px] font-semibold text-(--office-text) shadow-sm transition-colors hover:border-(--office-primary) ${
            activeCluster || activeSelection ? "hidden" : "flex"
          }`}
        >
          <Crosshair size={14} className="text-(--office-primary)" />

          <span className="hidden sm:inline">Fit Bounds</span>
        </button>

        {/* COMPACT FLOATING MAP LEGEND */}

        <div
          className={`absolute right-3 bottom-7 z-400 max-w-[calc(100%-60px)] flex-wrap items-center gap-x-3 gap-y-1 rounded-md border border-(--office-border-strong) bg-(--office-surface) px-2.5 py-1.5 text-[10px] font-semibold text-(--office-text) shadow-sm ${
            activeCluster || activeSelection ? "hidden" : "flex"
          }`}
        >
          {/* CRITICAL OUTBREAK */}

          <span className="flex items-center gap-1.5">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />

              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-600" />
            </span>
            Verified / Critical Outbreak
          </span>

          {/* FIELD DISPATCH */}

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-orange-600" />
            Field Dispatch
          </span>

          {/* PENDING REVIEW */}

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-600" />
            Pending Review
          </span>

          {/* RESOLVED */}

          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
            Resolved
          </span>
        </div>

        {/* FLOATING CLUSTER AND REPORT DETAILS */}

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