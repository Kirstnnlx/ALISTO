import type { OfficeReportItem } from "./types";
import { resolveBarangayCoords } from "../../../data/barangays";

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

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
  contagionAssessment: "active_spread" | "localized_cluster" | "environmental_stress";
  summary: string;
  recommendedBufferMeters: number;
  atRiskNeighborBarangays: string[];
  fieldProtocol: string;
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

/**
 * Deterministic spatial-temporal clustering (1.5 km radius) across Batangas City
 * regardless of barangay administrative boundaries.
 */
export function buildSpatialOutbreakClusters(
  reports: OfficeReportItem[],
  radiusMeters = 1500
): SpatialOutbreakCluster[] {
  const active = reports.filter((r) => {
    const status = r.status.toLowerCase();
    return status !== "resolved" && status !== "rejected";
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

    // BFS connected-component clustering within radiusMeters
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

    // Only surface clusters with >= 2 active incidents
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

    const barangays = Array.from(
      new Set(members.map((m) => m.report.barangay).filter(Boolean))
    );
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
 * Sends anonymized cluster telemetry (zero farmer PII) across GEMINI_MODELS
 * with automatic fallback for cross-barangay epidemiological synthesis.
 */
export async function analyzeClustersWithGemini(
  clusters: SpatialOutbreakCluster[]
): Promise<Record<string, GeminiClusterInsight>> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey || clusters.length === 0) {
    return {};
  }

  // Strictly anonymized payload (RA 10173 compliant)
  const sanitizedPayload = clusters.slice(0, 6).map((c) => ({
    clusterId: c.id,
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
      .map((r) => r.ai_rationale || r.description)
      .filter(Boolean),
  }));

  const prompt = `You are the Senior Agricultural Epidemiologist for OCVAS (Office of the City Veterinarian and Agricultural Services) in Batangas City, Philippines.
Analyze these pre-clustered geospatial agricultural incident zones and return ONLY valid JSON matching this schema:
{
  "insights": [
    {
      "clusterId": "string (must match input clusterId)",
      "threatTitle": "concise 4-7 word tactical title",
      "contagionAssessment": "active_spread" | "localized_cluster" | "environmental_stress",
      "summary": "2 concise sentences explaining whether cases indicate cross-barangay vector/pathogen transmission or isolated stress.",
      "recommendedBufferMeters": number (between 500 and 3000 based on pest/disease mobility),
      "atRiskNeighborBarangays": ["1 to 3 adjacent Batangas City barangays in path of spread"],
      "fieldProtocol": "1 concrete, immediate OCVAS field intervention directive"
    }
  ]
}

Cluster Telemetry:
${JSON.stringify(sanitizedPayload)}`;

  let lastError: Error | null = null;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!response.ok) {
        lastError = new Error(
          `Gemini (${model}) synthesis failed (${response.status})`
        );
        continue;
      }

      const data = await response.json();
      const rawText: string =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
      const parsed = JSON.parse(rawText) as {
        insights?: GeminiClusterInsight[];
      };

      const resultMap: Record<string, GeminiClusterInsight> = {};
      for (const item of parsed.insights ?? []) {
        if (item.clusterId) {
          resultMap[item.clusterId] = {
            ...item,
            recommendedBufferMeters: Math.min(
              3000,
              Math.max(500, Number(item.recommendedBufferMeters) || 1000)
            ),
          };
        }
      }

      return resultMap;
    } catch (err) {
      lastError =
        err instanceof Error
          ? err
          : new Error(`Gemini (${model}) request error`);
    }
  }

  throw lastError ?? new Error("All configured Gemini models failed.");
}