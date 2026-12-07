import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Clock, Layers, MapPin, Sprout, ArrowRight } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import {
  isValidSurveillanceReport,
  type OutbreakMapCluster,
} from "../../../lib/services/office";
import type { OfficeReportItem } from "../../../lib/services/office/types";
import {
  BATANGAS_CITY_CENTER,
  resolveBarangayCoords,
} from "../../../data/barangays";
import {
  buildSpatialOutbreakClusters,
  fetchSavedClusterInsights,
  type GeminiClusterInsight,
  type SpatialOutbreakCluster,
} from "../../../lib/services/office/outbreakClustering";

interface OutbreakMapOverviewProps {
  clusters: OutbreakMapCluster[];
  selectedCluster: OutbreakMapCluster | null;
  onSelectCluster: (cluster: OutbreakMapCluster) => void;
  onViewMore: () => void;
  loading: boolean;
  reports?: OfficeReportItem[];
}

function normalizeBarangayKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/^brgy\.?\s+/i, "");
}

function formatBarangayLabel(name: string): string {
  const trimmed = name.trim();
  return /^brgy\.?\s+/i.test(trimmed) ? trimmed : `Brgy. ${trimmed}`;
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
  isSelected: boolean,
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
  const onSelectClusterRef = useRef(onSelectCluster);

  useEffect(() => {
    onSelectClusterRef.current = onSelectCluster;
  }, [onSelectCluster]);

  const [savedInsights, setSavedInsights] = useState<
    Record<string, GeminiClusterInsight>
  >({});

  const validReports = useMemo(
    () => reports.filter(isValidSurveillanceReport),
    [reports],
  );

  const spatialClusters = useMemo(() => {
    if (validReports.length === 0) return [];
    return buildSpatialOutbreakClusters(validReports, 1500);
  }, [validReports]);

  if (spatialClusters.length === 0 && Object.keys(savedInsights).length > 0) {
    setSavedInsights({});
  }

  // Active spatial outbreak cluster count (1.5 km multi-report zones)
  const activeClusterCount = useMemo(() => {
    if (validReports.length > 0) return spatialClusters.length;
    return clusters.filter((c) => c.status.toLowerCase() !== "resolved").length;
  }, [validReports.length, spatialClusters.length, clusters]);

  useEffect(() => {
    if (spatialClusters.length === 0) return;

    let cancelled = false;

    const loadSaved = () => {
      void fetchSavedClusterInsights(spatialClusters).then((saved) => {
        if (!cancelled) {
          setSavedInsights(saved);
        }
      });
    };

    loadSaved();

    const channel = supabase
      .channel("ocvas-overview-cluster-insights")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "outbreak_cluster_insights" },
        loadSaved,
      )
      .subscribe();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [spatialClusters]);

  const activeCluster = selectedCluster ?? clusters[0] ?? null;

  const selectedTelemetry = useMemo(() => {
    if (!activeCluster) return null;
    const targetBrgy = normalizeBarangayKey(activeCluster.barangay);

    const matchedSpatial = spatialClusters.find((sc) =>
      sc.barangays.some((b) => normalizeBarangayKey(b) === targetBrgy),
    );
    const savedBrief = matchedSpatial
      ? (savedInsights[matchedSpatial.id] ?? null)
      : null;

    const brgyReports = validReports.filter(
      (r) => normalizeBarangayKey(r.barangay ?? "") === targetBrgy,
    );

    const aiDiagnosis =
      brgyReports.find((r) => Boolean(r.ai_classification))
        ?.ai_classification || null;

    const verifiedOrCritical = brgyReports.filter((r) => {
      const st = r.status.toLowerCase();
      const sev = r.ai_severity.toLowerCase();
      return st !== "resolved" && (st === "verified" || sev === "critical");
    }).length;

    const pendingCount = brgyReports.filter(
      (r) => r.status.toLowerCase() === "pending",
    ).length;

    const latestReportIso =
      brgyReports
        .map((r) => r.created_at)
        .filter(Boolean)
        .sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;

    const lastUpdatedIso = savedBrief?.updatedAt ?? latestReportIso;

    const bufferMeters =
      savedBrief?.recommendedBufferMeters ??
      matchedSpatial?.recommendedBufferMeters ??
      null;

    return {
      matchedSpatial,
      savedBrief,
      aiDiagnosis,
      incidentCount:
        brgyReports.length > 0 ? brgyReports.length : activeCluster.reportCount,
      verifiedOrCritical,
      pendingCount,
      bufferKm: bufferMeters !== null ? (bufferMeters / 1000).toFixed(2) : null,
      lastUpdatedIso,
      lastUpdatedLabel: formatRelativeTime(lastUpdatedIso),
    };
  }, [activeCluster, spatialClusters, savedInsights, validReports]);

  // Initialize Leaflet mini-radar map with ResizeObserver so tiles never clip
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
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

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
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

    const resolveClusterForZone = (
      sc: SpatialOutbreakCluster,
    ): OutbreakMapCluster | undefined => {
      const zoneBarangays = new Set(sc.barangays.map(normalizeBarangayKey));
      const matching = clusters.filter((c) =>
        zoneBarangays.has(normalizeBarangayKey(c.barangay)),
      );
      if (matching.length === 0) return clusters[0];
      return (
        matching.find((c) => c.severity.toLowerCase() === "critical") ??
        [...matching].sort((a, b) => b.reportCount - a.reportCount)[0]
      );
    };

    // Draw interactive 1.5 km spatial outbreak buffer zones
    spatialClusters.forEach((sc, index) => {
      const insight = savedInsights[sc.id];
      const bufferMeters =
        insight?.recommendedBufferMeters ?? sc.recommendedBufferMeters;
      const strokeColor =
        sc.severityLevel === "critical" ? "#DC2626" : "#EA580C";

      const isZoneSelected = Boolean(
        activeCluster &&
        sc.barangays.some(
          (b) =>
            normalizeBarangayKey(b) ===
            normalizeBarangayKey(activeCluster.barangay),
        ),
      );

      const zoneCircle = L.circle(sc.centroid, {
        radius: bufferMeters,
        color: strokeColor,
        weight: isZoneSelected ? 2.5 : 1.5,
        dashArray: isZoneSelected ? undefined : "5 5",
        fillColor: strokeColor,
        fillOpacity: isZoneSelected ? 0.22 : 0.11,
        interactive: true,
      });

      const zoneLabel =
        insight?.threatTitle || `Outbreak Cluster #${index + 1}`;
      const barangaySummary = sc.barangays.map(formatBarangayLabel).join(", ");

      zoneCircle.bindTooltip(
        `<div style="font-family:inherit;padding:2px 4px;">
          <div style="font-size:11px;font-weight:700;color:#2E221E;">${zoneLabel}</div>
          <div style="font-size:10px;color:#6E5D56;">${barangaySummary} • ${(bufferMeters / 1000).toFixed(1)} km zone (Click to inspect)</div>
        </div>`,
        { sticky: true },
      );

      zoneCircle.on("click", () => {
        const target = resolveClusterForZone(sc);
        if (target) {
          onSelectClusterRef.current(target);
          map.flyTo(sc.centroid, 13, { duration: 0.6 });
        }
      });

      zoneCircle.addTo(group);
    });

    // Draw barangay outbreak markers
    clusters.forEach((cluster) => {
      const coords = parseClusterCoords(cluster);
      boundsPoints.push(coords);

      const isSelected = activeCluster?.id === cluster.id;

      const marker = L.marker(coords, {
        icon: createOverviewTacticalIcon(cluster, isSelected),
        zIndexOffset: isSelected ? 1000 : 200,
      });

      marker.bindTooltip(
        `<div style="font-family:inherit;padding:1px 3px;">
          <div style="font-size:11px;font-weight:700;color:#2E221E;">${formatBarangayLabel(cluster.barangay)}</div>
          <div style="font-size:10px;color:#6E5D56;">${cluster.reportCount} ${cluster.reportCount === 1 ? "report" : "reports"} • ${cluster.severity}</div>
        </div>`,
        { direction: "top", offset: [0, -10] },
      );

      marker.on("click", () => {
        onSelectClusterRef.current(cluster);
        map.flyTo(coords, 13, { duration: 0.6 });
      });

      marker.addTo(group);
    });

    if (activeCluster) {
      map.flyTo(parseClusterCoords(activeCluster), 13, { duration: 0.6 });
    } else if (boundsPoints.length > 0) {
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [32, 32],
        maxZoom: 13,
      });
    }
  }, [clusters, activeCluster, spatialClusters, savedInsights]);

  return (
    <div className="h-fit rounded-[10px] border border-(--office-border-strong) bg-(--office-surface) p-3.5 shadow-(--office-shadow-sm)">
      {/* SECTION HEADER */}

      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-(--office-text)">
            Outbreak Map Overview
          </h2>

          <p className="mt-1 text-[11px] leading-relaxed text-(--office-text-secondary)">
            Live Batangas City coordinates &amp; 1.5 km spatial clusters • Click
            any marker or buffer zone to inspect
          </p>
        </div>

        {/* ACTIVE CLUSTER COUNT */}

        {clusters.length > 0 && (
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-(--office-border-strong) bg-transparent px-2.5 py-1 text-[11px] font-semibold text-(--office-text)">
            <Layers
              size={14}
              strokeWidth={1.8}
              className="text-(--office-primary)"
              aria-hidden="true"
            />

            <span>
              {activeClusterCount} Active Outbreak{" "}
              {activeClusterCount === 1 ? "Cluster" : "Clusters"}
            </span>
          </div>
        )}
      </div>

      {/* EMPTY STATE */}

      {clusters.length === 0 && !loading ? (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-(--office-border-strong) bg-(--office-surface-subtle) text-xs text-(--office-text-muted)">
          No reported barangay clusters yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-12">
          {/* EXISTING INTERACTIVE LEAFLET MAP */}

          <div className="relative min-h-72 overflow-hidden rounded-lg border border-(--office-border-strong) bg-(--office-surface-subtle) md:col-span-7">
            <div
              ref={mapContainerRef}
              className="absolute inset-0 z-0 h-full w-full"
            />

            {/* MAP SUMMARY */}

            <span className="pointer-events-none absolute bottom-2.5 left-2.5 z-400 rounded-md border border-(--office-border) bg-(--office-surface) px-2 py-1 text-[10px] font-semibold text-(--office-text-secondary) shadow-sm">
              {activeClusterCount}{" "}
              {activeClusterCount === 1 ? "Cluster" : "Clusters"} •{" "}
              {clusters.length}{" "}
              {clusters.length === 1 ? "Barangay" : "Barangays"}
            </span>
          </div>

          {/* SELECTED OUTBREAK DETAILS */}

          {activeCluster && selectedTelemetry ? (
            <div className="flex min-w-0 flex-col justify-between rounded-lg border border-(--office-border) bg-(--office-surface-subtle) p-3 md:col-span-5">
              <div>
                {/* BARANGAY AND SEVERITY */}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-(--office-text)">
                    {formatBarangayLabel(activeCluster.barangay)}
                  </span>

                  {/* OUTLINED SEVERITY INDICATOR */}

                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-transparent px-2.5 py-1 text-[10px] font-bold ${
                      activeCluster.severity.toLowerCase() === "critical"
                        ? "border-(--office-danger) text-(--office-danger)"
                        : "border-(--office-warning) text-(--office-warning)"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                        activeCluster.severity.toLowerCase() === "critical"
                          ? "office-critical-dot bg-(--office-danger)"
                          : "bg-(--office-warning)"
                      }`}
                    />

                    {activeCluster.severity}
                  </span>
                </div>

                {/* AI DIAGNOSIS / SAVED GEMINI BRIEF */}

                <div className="mt-1.5 text-[11px] font-semibold leading-relaxed text-(--office-text-secondary)">
                  <span className="wrap-break-word">
                    {selectedTelemetry.savedBrief?.threatTitle ||
                      selectedTelemetry.aiDiagnosis ||
                      activeCluster.issue}
                  </span>
                </div>

                {/* MULTIPLE BARANGAY ZONE */}

                {selectedTelemetry.matchedSpatial &&
                  selectedTelemetry.matchedSpatial.barangays.length > 1 && (
                    <div className="mt-1.5 text-[10px] font-medium leading-relaxed text-(--office-text-muted)">
                      Part of{" "}
                      {selectedTelemetry.matchedSpatial.barangays.length}
                      -barangay zone (
                      {selectedTelemetry.matchedSpatial.barangays
                        .map(formatBarangayLabel)
                        .join(", ")}
                      )
                    </div>
                  )}

                {/* CLUSTER METRICS */}

                <div className="mt-3 grid grid-cols-3 divide-x divide-(--office-border) rounded-lg border border-(--office-border) bg-(--office-surface) py-2.5 text-center">
                  {/* INCIDENT COUNT */}

                  <div className="min-w-0 px-1">
                    <div className="text-[9px] font-semibold uppercase tracking-wide text-(--office-text-muted)">
                      Incidents
                    </div>

                    <div className="mt-1 font-display text-lg font-extrabold leading-tight tabular-nums text-(--office-text)">
                      {selectedTelemetry.incidentCount}
                    </div>
                  </div>

                  {/* BUFFER ZONE */}

                  <div className="min-w-0 px-1">
                    <div className="text-[9px] font-semibold uppercase tracking-wide text-(--office-text-muted)">
                      Buffer Zone
                    </div>

                    <div className="mt-1 font-display text-base font-extrabold leading-tight tabular-nums text-(--office-text)">
                      {selectedTelemetry.bufferKm ? (
                        <>
                          {selectedTelemetry.bufferKm}
                          <span className="ml-0.5 text-[10px] font-semibold">
                            km
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-semibold text-(--office-text-muted)">
                          Isolated
                        </span>
                      )}
                    </div>
                  </div>

                  {/* CRITICAL OR PENDING COUNT */}

                  <div className="min-w-0 px-1">
                    <div className="text-[9px] font-semibold uppercase tracking-wide text-(--office-text-muted)">
                      {selectedTelemetry.verifiedOrCritical > 0
                        ? "Critical"
                        : "Pending"}
                    </div>

                    <div
                      className={`mt-1 font-display text-lg font-extrabold leading-tight tabular-nums ${
                        selectedTelemetry.verifiedOrCritical > 0
                          ? "text-(--office-danger)"
                          : "text-(--office-warning)"
                      }`}
                    >
                      {selectedTelemetry.verifiedOrCritical > 0
                        ? selectedTelemetry.verifiedOrCritical
                        : selectedTelemetry.pendingCount}
                    </div>
                  </div>
                </div>

                {/* ADDITIONAL OUTBREAK INFORMATION */}

                <dl className="mt-3 space-y-2 border-t border-(--office-border) pt-2.5 text-[11px]">
                  {/* PRIMARY CROP */}

                  <div className="flex items-start justify-between gap-2">
                    <dt className="flex shrink-0 items-center gap-1.5 text-(--office-text-secondary)">
                      <Sprout
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                        className="text-(--office-primary)"
                      />

                      <span>Primary Crop</span>
                    </dt>

                    <dd className="min-w-0 wrap-break-word text-right font-semibold text-(--office-text)">
                      {activeCluster.crop}
                    </dd>
                  </div>

                  {/* GPS COORDINATES */}

                  <div className="flex items-start justify-between gap-2">
                    <dt className="flex shrink-0 items-center gap-1.5 text-(--office-text-secondary)">
                      <MapPin
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                        className="text-(--office-primary)"
                      />

                      <span>GPS</span>
                    </dt>

                    <dd className="min-w-0 wrap-break-word text-right font-mono text-[10px] text-(--office-text)">
                      {activeCluster.coords}
                    </dd>
                  </div>

                  {/* LAST UPDATED */}

                  <div className="flex items-center justify-between gap-2">
                    <dt className="flex shrink-0 items-center gap-1.5 text-(--office-text-secondary)">
                      <Clock
                        size={14}
                        strokeWidth={1.8}
                        aria-hidden="true"
                        className="text-(--office-primary)"
                      />

                      <span>Last Updated</span>
                    </dt>

                    <dd
                      title={
                        selectedTelemetry.lastUpdatedIso
                          ? new Date(
                              selectedTelemetry.lastUpdatedIso,
                            ).toLocaleString()
                          : undefined
                      }
                      className="text-right font-semibold text-(--office-text)"
                    >
                      {selectedTelemetry.lastUpdatedLabel ?? "Recently"}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* OPEN FULL OUTBREAK MAP */}

              <button
                type="button"
                onClick={onViewMore}
                className="group mt-3 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-transparent bg-(--office-primary) px-2 py-2 text-[11px] font-semibold text-(--office-on-primary) transition-colors duration-200 hover:bg-(--office-primary-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--office-primary)"
              >
                <span>Open Full Outbreak Map</span>

                <ArrowRight
                  size={14}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  className="transition-transform duration-200 motion-safe:group-hover:translate-x-0.5"
                />
              </button>
            </div>
          ) : (
            /* NO SELECTED CLUSTER */

            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-(--office-border-strong) bg-(--office-surface-subtle) p-3 text-center text-xs text-(--office-text-muted) md:col-span-5">
              Select a marker or buffer zone on the map to inspect cluster
              details.
            </div>
          )}
        </div>
      )}
    </div>
  );
}