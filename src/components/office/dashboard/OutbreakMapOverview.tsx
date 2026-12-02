import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Clock,
  MapPin,
  Sprout,
} from "lucide-react";
import { supabase } from "../../../lib/supabase";
import type { OutbreakMapCluster } from "../../../lib/services/office";
import type { OfficeReportItem } from "../../../lib/services/office/types";
import {
  BATANGAS_CITY_CENTER,
  resolveBarangayCoords,
} from "../../../data/barangays";
import {
  buildSpatialOutbreakClusters,
  fetchSavedClusterInsights,
  type GeminiClusterInsight,
} from "../../../lib/services/office/outbreakClustering";

interface OutbreakMapOverviewProps {
  clusters: OutbreakMapCluster[];
  selectedCluster: OutbreakMapCluster | null;
  onSelectCluster: (cluster: OutbreakMapCluster) => void;
  onViewMore: () => void;
  loading: boolean;
  reports?: OfficeReportItem[];
}

function formatRelativeTime(isoTimestamp?: string | null): string | null {
  if (!isoTimestamp) return null;
  const parsed = Date.parse(isoTimestamp);
  if (Number.isNaN(parsed)) return null;

  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return "Just now";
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

function parseClusterCoords(cluster: OutbreakMapCluster): [number, number] {
  const match = cluster.coords.match(/(-?\d+(?:\.\d+)?)\D+(-?\d+(?:\.\d+)?)/);
  if (match) {
    const lat = Number(match[1]);
    const lng = Number(match[2]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && lat !== 0 && lng !== 0) {
      return [lat, lng];
    }
  }
  return resolveBarangayCoords(cluster.barangay);
}

function createOverviewTacticalIcon(
  cluster: OutbreakMapCluster,
  isSelected: boolean
): L.DivIcon {
  const status = cluster.status.toLowerCase();
  const severity = cluster.severity.toLowerCase();

  const isResolved = status === "resolved";
  const isOutbreak =
    !isResolved && (status === "verified" || severity === "critical");
  const isInField =
    !isResolved &&
    !isOutbreak &&
    (status === "under_review" || status === "needs_info");

  const dotColor = isResolved
    ? "#15803D"
    : isOutbreak
      ? "#DC2626"
      : isInField
        ? "#EA580C"
        : "#D97706";

  const radarColor = isResolved
    ? "rgba(21, 128, 61, 0.25)"
    : isOutbreak
      ? "rgba(220, 38, 38, 0.48)"
      : isInField
        ? "rgba(234, 88, 12, 0.38)"
        : "rgba(217, 119, 6, 0.28)";

  const pulse = isOutbreak || isInField;
  const boxSize = isSelected ? 48 : 38;
  const coreSize = isSelected ? 16 : 13;

  const pulseMarkup = pulse
    ? `
      <span class="alisto-radar-ring-1" style="
        position:absolute;
        inset:5px;
        border-radius:9999px;
        border:2px solid ${dotColor};
        background:radial-gradient(circle, transparent 45%, ${radarColor} 100%);
        box-shadow:0 0 10px ${radarColor};
        pointer-events:none;
      "></span>
      <span class="alisto-radar-ring-2" style="
        position:absolute;
        inset:5px;
        border-radius:9999px;
        border:1.5px solid ${dotColor};
        background:transparent;
        pointer-events:none;
      "></span>
    `
    : "";

  const selectionReticle = isSelected
    ? `
      <span class="alisto-selection-reticle" style="
        position:absolute;
        inset:4px;
        border-radius:9999px;
        border:2px dashed ${dotColor};
        box-shadow:0 0 12px ${radarColor};
        pointer-events:none;
      "></span>
    `
    : "";

  return L.divIcon({
    className: "alisto-map-pin",
    iconSize: [boxSize, boxSize],
    iconAnchor: [boxSize / 2, boxSize / 2],
    html: `
      <div class="alisto-map-pin-inner" style="
        position:relative;
        width:${boxSize}px;
        height:${boxSize}px;
        display:flex;
        align-items:center;
        justify-content:center;
        cursor:pointer;
      ">
        ${pulseMarkup}
        ${selectionReticle}
        <span class="${pulse ? "alisto-core-pulse" : ""}" style="
          position:relative;
          z-index:3;
          width:${coreSize}px;
          height:${coreSize}px;
          border-radius:9999px;
          background:${dotColor};
          border:2.5px solid #ffffff;
          box-shadow:0 2px 8px rgba(0,0,0,0.4), 0 0 0 2px ${radarColor};
        "></span>
      </div>
    `,
  });
}

export default function OutbreakMapOverview({
  clusters,
  selectedCluster,
  onSelectCluster,
  onViewMore,
  loading,
  reports = [],
}: OutbreakMapOverviewProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [savedInsights, setSavedInsights] = useState<
    Record<string, GeminiClusterInsight>
  >({});

  const spatialClusters = useMemo(() => {
    if (reports.length === 0) return [];
    const valid = reports.filter((r) => r.status.toLowerCase() !== "rejected");
    return buildSpatialOutbreakClusters(valid, 1500);
  }, [reports]);

  useEffect(() => {
    if (spatialClusters.length === 0) return;

    let cancelled = false;
    const loadSaved = () => {
      void fetchSavedClusterInsights(spatialClusters).then((saved) => {
        if (!cancelled && Object.keys(saved).length > 0) {
          setSavedInsights((prev) => ({ ...prev, ...saved }));
        }
      });
    };

    loadSaved();

    const channel = supabase
      .channel("ocvas-overview-cluster-insights")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "outbreak_cluster_insights" },
        loadSaved
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [spatialClusters]);

  const selectedTelemetry = useMemo(() => {
    if (!selectedCluster) return null;
    const targetBrgy = selectedCluster.barangay.trim().toLowerCase();

    const matchedSpatial = spatialClusters.find((sc) =>
      sc.barangays.some((b) => b.trim().toLowerCase() === targetBrgy)
    );
    const savedBrief = matchedSpatial
      ? savedInsights[matchedSpatial.id] ?? null
      : null;

    const brgyReports = reports.filter(
      (r) =>
        r.status.toLowerCase() !== "rejected" &&
        r.barangay?.trim().toLowerCase() === targetBrgy
    );

    const aiDiagnosis =
      brgyReports.find((r) => Boolean(r.ai_classification))
        ?.ai_classification || null;

    const verifiedOrCritical = brgyReports.filter((r) => {
      const st = r.status.toLowerCase();
      const sev = r.ai_severity.toLowerCase();
      return st === "verified" || sev === "critical";
    }).length;

    const pendingCount = brgyReports.filter(
      (r) => r.status.toLowerCase() === "pending"
    ).length;

    const latestReportIso =
      brgyReports
        .map((r) => r.created_at)
        .filter(Boolean)
        .sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;

    const lastUpdatedIso = savedBrief?.updatedAt ?? latestReportIso;
    const isAiTimestamp = Boolean(savedBrief?.updatedAt);

    const bufferMeters =
      savedBrief?.recommendedBufferMeters ??
      matchedSpatial?.recommendedBufferMeters ??
      1500;

    return {
      savedBrief,
      aiDiagnosis,
      incidentCount:
        brgyReports.length > 0
          ? brgyReports.length
          : selectedCluster.reportCount,
      verifiedOrCritical,
      pendingCount,
      bufferKm: (bufferMeters / 1000).toFixed(2),
      lastUpdatedIso,
      lastUpdatedLabel: formatRelativeTime(lastUpdatedIso),
      isAiTimestamp,
    };
  }, [selectedCluster, spatialClusters, savedInsights, reports]);

  // Initialize non-cluttered Leaflet mini-radar map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: BATANGAS_CITY_CENTER,
      zoom: 11,
      zoomControl: false,
      attributionControl: false,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxNativeZoom: 19,
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    if (clusters.length === 0) return;

    const boundsPoints: [number, number][] = [];

    spatialClusters.forEach((sc) => {
      const insight = savedInsights[sc.id];
      const bufferMeters =
        insight?.recommendedBufferMeters ?? sc.recommendedBufferMeters;
      const strokeColor =
        sc.severityLevel === "critical" ? "#DC2626" : "#EA580C";

      L.circle(sc.centroid, {
        radius: bufferMeters,
        color: strokeColor,
        weight: 1.5,
        dashArray: "5 5",
        fillColor: strokeColor,
        fillOpacity: 0.12,
      }).addTo(group);
    });

    clusters.forEach((cluster) => {
      const coords = parseClusterCoords(cluster);
      boundsPoints.push(coords);

      const isSelected = selectedCluster?.id === cluster.id;

      const marker = L.marker(coords, {
        icon: createOverviewTacticalIcon(cluster, isSelected),
        zIndexOffset: isSelected ? 1000 : 200,
      });

      marker.bindTooltip(
        `<div style="font-family:inherit;padding:1px 3px;">
          <div style="font-size:11px;font-weight:700;color:#2E221E;">Brgy. ${cluster.barangay}</div>
          <div style="font-size:10px;color:#6E5D56;">${cluster.reportCount} ${cluster.reportCount === 1 ? "report" : "reports"} • ${cluster.severity}</div>
        </div>`,
        { direction: "top", offset: [0, -10] }
      );

      marker.on("click", () => {
        onSelectCluster(cluster);
        map.flyTo(coords, 13, { duration: 0.6 });
      });

      marker.addTo(group);
    });

    if (selectedCluster) {
      map.flyTo(parseClusterCoords(selectedCluster), 13, { duration: 0.6 });
    } else if (boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [32, 32],
        maxZoom: 13,
      });
    }
  }, [clusters, selectedCluster, spatialClusters, savedInsights, onSelectCluster]);

  return (
    <div className="flex-1 rounded-2xl border border-alisto-surface-border bg-alisto-surface p-5 shadow-xs">
      <div className="mb-4">
        <h2 className="font-display text-base font-bold text-alisto-primary">
          Outbreak Map Overview
        </h2>
        <p className="text-xs text-alisto-muted">
          Live Batangas City coordinates &amp; 1.5 km spatial clusters • Select a marker to inspect
        </p>
      </div>

      {clusters.length === 0 && !loading ? (
        <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-alisto-surface-border bg-white text-xs text-alisto-muted">
          No reported barangay clusters yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="relative h-72 overflow-hidden rounded-xl border border-alisto-surface-border bg-[#efeae1] md:col-span-7">
            <div ref={mapContainerRef} className="z-0 h-full w-full" />

            <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-400 rounded-md border border-alisto-surface-border/80 bg-white/90 px-2 py-0.5 text-[10px] font-semibold text-alisto-earth backdrop-blur-xs">
              Batangas City Surveillance Zone ({clusters.length}{" "}
              {clusters.length === 1 ? "zone" : "zones"})
            </span>
          </div>

          {selectedCluster && selectedTelemetry && (
            <div className="flex flex-col justify-between rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg p-4 md:col-span-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-alisto-primary">
                    Brgy. {selectedCluster.barangay}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      selectedCluster.severity === "Critical"
                        ? "bg-alisto-danger/10 text-alisto-danger"
                        : "bg-alisto-amber/20 text-alisto-earth"
                    }`}
                  >
                    {selectedCluster.severity}
                  </span>
                </div>

                {/* AI Diagnosis / Saved Gemini Brief Title */}
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-alisto-terracotta-dark">
                  <span className="truncate">
                    {selectedTelemetry.savedBrief?.threatTitle ||
                      selectedTelemetry.aiDiagnosis ||
                      selectedCluster.issue}
                  </span>
                </div>

                {/* Quick 3-Column Cluster Metrics */}
                <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-alisto-surface-border bg-white/85 p-2 text-center">
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-alisto-muted">
                      Incidents
                    </div>
                    <div className="font-display text-sm font-bold text-alisto-primary">
                      {selectedTelemetry.incidentCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-alisto-muted">
                      Buffer Zone
                    </div>
                    <div className="font-display text-sm font-bold text-alisto-terracotta-dark">
                      {selectedTelemetry.bufferKm} km
                    </div>
                  </div>
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-alisto-muted">
                      {selectedTelemetry.verifiedOrCritical > 0
                        ? "Critical"
                        : "Pending"}
                    </div>
                    <div
                      className={`font-display text-sm font-bold ${
                        selectedTelemetry.verifiedOrCritical > 0
                          ? "text-alisto-danger"
                          : "text-amber-700"
                      }`}
                    >
                      {selectedTelemetry.verifiedOrCritical > 0
                        ? selectedTelemetry.verifiedOrCritical
                        : selectedTelemetry.pendingCount}
                    </div>
                  </div>
                </div>

                <dl className="mt-3 space-y-2 border-t border-alisto-surface-border pt-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-alisto-muted">
                      <Sprout size={13} />
                      <span>Primary Crop</span>
                    </dt>
                    <dd className="font-semibold text-alisto-text">
                      {selectedCluster.crop}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-alisto-muted">
                      <MapPin size={13} />
                      <span>GPS</span>
                    </dt>
                    <dd className="font-mono text-[11px] text-alisto-text">
                      {selectedCluster.coords}
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex items-center gap-1.5 text-alisto-muted">
                      <Clock size={13} />
                      <span>Last Updated</span>
                    </dt>
                    <dd
                      title={
                        selectedTelemetry.lastUpdatedIso
                          ? new Date(
                              selectedTelemetry.lastUpdatedIso
                            ).toLocaleString()
                          : undefined
                      }
                      className="inline-flex items-center gap-1 font-semibold text-alisto-primary"
                    >
                      <span>
                        {selectedTelemetry.lastUpdatedLabel ?? "Recently"}
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={onViewMore}
                className="mt-3.5 w-full rounded-xl border border-alisto-surface-border bg-white py-2 text-xs font-semibold text-alisto-primary transition hover:border-alisto-primary"
              >
                Open Full Outbreak Map
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}