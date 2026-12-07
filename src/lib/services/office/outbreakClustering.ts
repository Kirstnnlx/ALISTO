import type { OfficeReportItem } from "./types";
import { resolveBarangayCoords } from "../../../data/barangays";
import { isValidSurveillanceReport } from "./officeHelpers";
import { supabase } from "../../supabase";

export interface SpatialOutbreakCluster {
  id: string;
  centroid: [number, number];
  spreadRadiusMeters: number;
  recommendedBufferMeters: number;
  reports: OfficeReportItem[];
  barangays: string[];
  crops: string[];
  diagnoses: string[];
  outbreakCount: number;
  inFieldCount: number;
  pendingCount: number;
  severityLevel: "critical" | "elevated" | "watch";
  latestTimestamp: string;
}

export interface GeminiClusterInsight {
  clusterId: string;
  threatTitle: string;
  contagionAssessment:
    | "active_spread"
    | "localized_cluster"
    | "environmental_stress";
  summary: string;
  recommendedBufferMeters: number;
  atRiskNeighborBarangays: string[];
  fieldProtocol: string;
  updatedAt?: string;
}

const EARTH_RADIUS_METERS = 6_371_000;

export function haversineMeters(
  [lat1, lon1]: [number, number],
  [lat2, lon2]: [number, number]
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getReportCoords(rep: OfficeReportItem): [number, number] {
  if (typeof rep.latitude === "number" && typeof rep.longitude === "number") {
    return [rep.latitude, rep.longitude];
  }
  return resolveBarangayCoords(rep.barangay);
}

function normalizeBarangayLabel(name: string): string {
  return name.trim().replace(/^brgy\.?\s+/i, "");
}

export function buildSpatialOutbreakClusters(
  reports: OfficeReportItem[],
  radiusMeters = 1500
): SpatialOutbreakCluster[] {
  const active = reports.filter((r) => {
    if (!isValidSurveillanceReport(r)) return false;
    return r.status.toLowerCase() !== "resolved";
  });

  if (active.length === 0) return [];

  const points = active.map((rep) => ({
    report: rep,
    coords: getReportCoords(rep),
  }));

  const visited = new Set<number>();
  const clusters: SpatialOutbreakCluster[] = [];

  for (let i = 0; i < points.length; i++) {
    if (visited.has(i)) continue;

    const queue = [i];
    visited.add(i);
    const memberIndices: number[] = [];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      memberIndices.push(curr);

      for (let j = 0; j < points.length; j++) {
        if (visited.has(j)) continue;
        const dist = haversineMeters(points[curr].coords, points[j].coords);
        if (dist <= radiusMeters) {
          visited.add(j);
          queue.push(j);
        }
      }
    }

    // only surface clusters with >= 2 active incidents
    if (memberIndices.length < 2) continue;

    const members = memberIndices.map((idx) => points[idx]);
    const avgLat =
      members.reduce((sum, m) => sum + m.coords[0], 0) / members.length;
    const avgLng =
      members.reduce((sum, m) => sum + m.coords[1], 0) / members.length;
    const centroid: [number, number] = [avgLat, avgLng];

    let maxDistFromCenter = 350;
    for (const m of members) {
      const d = haversineMeters(centroid, m.coords);
      if (d > maxDistFromCenter) maxDistFromCenter = d;
    }

    const barangayMap = new Map<string, string>();
    for (const m of members) {
      if (!m.report.barangay) continue;
      const cleaned = normalizeBarangayLabel(m.report.barangay);
      const key = cleaned.toLowerCase();
      if (!barangayMap.has(key)) {
        barangayMap.set(key, cleaned);
      }
    }
    const barangays = Array.from(barangayMap.values());

    const crops = Array.from(
      new Set(
        members
          .map((m) => m.report.crop_type)
          .filter((c) => Boolean(c) && c !== "Unspecified Crop")
      )
    );
    const diagnoses = Array.from(
      new Set(
        members
          .map((m) => m.report.ai_classification || m.report.category)
          .filter(Boolean)
      )
    );

    let outbreakCount = 0;
    let inFieldCount = 0;
    let pendingCount = 0;
    let latestTimestamp = members[0].report.created_at;

    for (const { report } of members) {
      const status = report.status.toLowerCase();
      const sev = report.ai_severity.toLowerCase();

      if (
        status === "verified" ||
        sev === "critical" ||
        (report.severity_confirmed && sev === "high")
      ) {
        outbreakCount++;
      } else if (status === "under_review" || status === "needs_info") {
        inFieldCount++;
      } else {
        pendingCount++;
      }

      if (report.created_at > latestTimestamp) {
        latestTimestamp = report.created_at;
      }
    }

    const severityLevel: SpatialOutbreakCluster["severityLevel"] =
      outbreakCount > 0
        ? "critical"
        : members.length >= 3 || inFieldCount > 0
          ? "elevated"
          : "watch";

    const recommendedBufferMeters = Math.round(
      Math.min(3000, Math.max(650, maxDistFromCenter + 450))
    );

    clusters.push({
      id: `cluster-${barangays[0]?.toLowerCase().replace(/\s+/g, "-") || "zone"}-${i}`,
      centroid,
      spreadRadiusMeters: Math.round(maxDistFromCenter),
      recommendedBufferMeters,
      reports: members.map((m) => m.report),
      barangays,
      crops,
      diagnoses,
      outbreakCount,
      inFieldCount,
      pendingCount,
      severityLevel,
      latestTimestamp,
    });
  }

  return clusters.sort((a, b) => {
    if (b.outbreakCount !== a.outbreakCount) {
      return b.outbreakCount - a.outbreakCount;
    }
    return b.reports.length - a.reports.length;
  });
}

/**
 * Deterministic key matching outbreak_cluster_insights.cluster_key across all staff sessions.
 */
export function buildClusterKey(cluster: SpatialOutbreakCluster): string {
  const brgyPart = [...cluster.barangays]
    .map((b) => normalizeBarangayLabel(b).toLowerCase().replace(/\s+/g, "-"))
    .sort()
    .join("_");
  const cropPart = [...cluster.crops]
    .map((c) => c.trim().toLowerCase().replace(/\s+/g, "-"))
    .sort()
    .join("_");
  return `${brgyPart || "zone"}::${cropPart || "general"}`;
}

// Loads shared Gemini cluster briefs saved in outbreak_cluster_insights so all OCVAS staff see them on mount.
export async function fetchSavedClusterInsights(
  clusters: SpatialOutbreakCluster[]
): Promise<Record<string, GeminiClusterInsight>> {
  if (clusters.length === 0) return {};

  const keyToClusterIds = new Map<string, string[]>();
  for (const c of clusters) {
    const key = buildClusterKey(c);
    const existing = keyToClusterIds.get(key);
    if (existing) {
      existing.push(c.id);
    } else {
      keyToClusterIds.set(key, [c.id]);
    }
  }

  const keys = Array.from(keyToClusterIds.keys());
  const { data, error } = await supabase
    .from("outbreak_cluster_insights")
    .select("*")
    .in("cluster_key", keys);

  if (error || !data) return {};

  const resultMap: Record<string, GeminiClusterInsight> = {};
  for (const row of data) {
    const matchedIds = keyToClusterIds.get(row.cluster_key);
    if (!matchedIds) continue;

    for (const clusterId of matchedIds) {
      resultMap[clusterId] = {
        clusterId,
        threatTitle: row.threat_title,
        contagionAssessment:
          row.contagion_assessment as GeminiClusterInsight["contagionAssessment"],
        summary: row.summary,
        recommendedBufferMeters: row.recommended_buffer_meters,
        atRiskNeighborBarangays: row.at_risk_neighbor_barangays ?? [],
        fieldProtocol: row.field_protocol,
        updatedAt: row.updated_at ?? row.created_at ?? undefined,
      };
    }
  }

  return resultMap;
}

export async function analyzeClustersWithGemini(
  clusters: SpatialOutbreakCluster[]
): Promise<Record<string, GeminiClusterInsight>> {
  if (clusters.length === 0) {
    return {};
  }

  const sanitizedPayload = clusters.slice(0, 6).map((c) => ({
    clusterId: c.id,
    clusterKey: buildClusterKey(c),
    centroid: {
      lat: Number(c.centroid[0].toFixed(4)),
      lng: Number(c.centroid[1].toFixed(4)),
    },
    barangays: c.barangays,
    incidentCount: c.reports.length,
    verifiedOrCriticalCount: c.outbreakCount,
    crops: c.crops,
    diagnoses: c.diagnoses,
    sampleRationales: c.reports
      .slice(0, 3)
      .map((r) => (r.ai_rationale || r.description || "").trim().slice(0, 280))
      .filter(Boolean),
  }));

  const { data, error } = await supabase.functions.invoke<{
    insights?: GeminiClusterInsight[];
    error?: string;
  }>("analyze-outbreak-clusters", {
    body: { clusters: sanitizedPayload },
  });

  if (error) {
    throw new Error(error.message || "Edge Function cluster synthesis failed.");
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  const nowIso = new Date().toISOString();
  const resultMap: Record<string, GeminiClusterInsight> = {};
  for (const item of data?.insights ?? []) {
    if (item.clusterId) {
      resultMap[item.clusterId] = {
        ...item,
        recommendedBufferMeters: Math.min(
          3000,
          Math.max(500, Number(item.recommendedBufferMeters) || 1000)
        ),
        updatedAt: item.updatedAt ?? nowIso,
      };
    }
  }

  return resultMap;
}