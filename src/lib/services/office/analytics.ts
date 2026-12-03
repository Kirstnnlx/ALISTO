import type { OfficeReportItem } from "./types";
import type { OcvasBulletin } from "./bulletins";
import type { SpatialOutbreakCluster } from "./outbreakClustering";

export type AnalyticsDateRange = "7d" | "30d" | "90d" | "all";

export interface AnalyticsFilterState {
  dateRange: AnalyticsDateRange;
  barangay: string;
  crop: string;
}

export interface AnalyticsKpiMetric {
  value: number;
  displayValue: string;
  deltaLabel: string;
  deltaTone: "positive" | "negative" | "neutral";
  subtitle: string;
}

export interface TrendBucket {
  key: string;
  label: string;
  critical: number;
  high: number;
  moderateLow: number;
  total: number;
  topThreatCount: number;
}

export interface BarangayHotspot {
  barangay: string;
  displayLabel: string;
  totalReports: number;
  criticalCount: number;
  activeCount: number;
  topThreat: string;
  hasActiveWarning: boolean;
  sharePercent: number;
}

export interface CropVulnerabilityRow {
  crop: string;
  totalReports: number;
  sharePercent: number;
  primaryThreat: string;
  primaryThreatCount: number;
  criticalCount: number;
}

export interface PipelineStageRow {
  key: "pending" | "under_review" | "verified" | "resolved" | "rejected";
  label: string;
  count: number;
  percent: number;
}

export interface UnwarnedClusterAlert {
  cluster: SpatialOutbreakCluster;
  barangaySummary: string;
  primaryThreat: string;
  cropsSummary: string;
}

export interface AnalyticsSummary {
  totalValidReports: number;
  rejectedReportsCount: number;
  topThreatName: string;
  kpis: {
    activeUnresolved: AnalyticsKpiMetric;
    avgTurnaroundHours: AnalyticsKpiMetric;
    revisitRecoveryRate: AnalyticsKpiMetric;
    unwarnedZones: AnalyticsKpiMetric;
  };
  trendBuckets: TrendBucket[];
  barangayHotspots: BarangayHotspot[];
  cropVulnerabilities: CropVulnerabilityRow[];
  pipelineStages: PipelineStageRow[];
  unwarnedClusters: UnwarnedClusterAlert[];
  availableBarangays: string[];
  availableCrops: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatBarangayLabel(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "Unspecified Barangay";
  return /^brgy\.?\s+/i.test(trimmed) ? trimmed : `Brgy. ${trimmed}`;
}

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").trim().replace(/\s+/g, " ");
}

function getRangeDurationMs(range: AnalyticsDateRange): number | null {
  switch (range) {
    case "7d":
      return 7 * DAY_MS;
    case "30d":
      return 30 * DAY_MS;
    case "90d":
      return 90 * DAY_MS;
    case "all":
    default:
      return null;
  }
}

function matchesEntityFilters(
  report: OfficeReportItem,
  filters: AnalyticsFilterState
): boolean {
  if (filters.barangay !== "all") {
    const targetBrgy = normalizeText(filters.barangay).toLowerCase();
    const reportBrgy = normalizeText(report.barangay).toLowerCase();
    if (reportBrgy !== targetBrgy) return false;
  }

  if (filters.crop !== "all") {
    const targetCrop = normalizeText(filters.crop).toLowerCase();
    const reportCrop = normalizeText(report.crop_type).toLowerCase();
    if (reportCrop !== targetCrop) return false;
  }

  return true;
}

export function filterReportsByScope(
  reports: OfficeReportItem[],
  filters: AnalyticsFilterState,
  nowMs = Date.now()
): {
  currentReports: OfficeReportItem[];
  previousReports: OfficeReportItem[];
} {
  const durationMs = getRangeDurationMs(filters.dateRange);
  const currentStartMs = durationMs !== null ? nowMs - durationMs : null;
  const previousStartMs =
    durationMs !== null && currentStartMs !== null
      ? currentStartMs - durationMs
      : null;

  const currentReports: OfficeReportItem[] = [];
  const previousReports: OfficeReportItem[] = [];

  for (const report of reports) {
    if (!matchesEntityFilters(report, filters)) continue;

    if (currentStartMs === null) {
      currentReports.push(report);
      continue;
    }

    const createdMs = Date.parse(report.created_at);
    if (Number.isNaN(createdMs)) continue;

    if (createdMs >= currentStartMs && createdMs <= nowMs) {
      currentReports.push(report);
    } else if (
      previousStartMs !== null &&
      createdMs >= previousStartMs &&
      createdMs < currentStartMs
    ) {
      previousReports.push(report);
    }
  }

  return { currentReports, previousReports };
}

function parseRevisitState(
  report: OfficeReportItem
): "completed" | "scheduled" | "none" {
  const rawNotes = (report as { expert_notes?: string | null }).expert_notes;
  if (!rawNotes) return "none";

  const lower = rawNotes.toLowerCase();
  if (
    lower.includes('"revisit_status":"completed"') ||
    lower.includes('"revisitstatus":"completed"') ||
    lower.includes("revisit: completed") ||
    lower.includes("follow-up completed")
  ) {
    return "completed";
  }
  if (
    lower.includes('"revisit_status":"scheduled"') ||
    lower.includes('"revisitstatus":"scheduled"') ||
    lower.includes("revisit: scheduled") ||
    lower.includes("+10d")
  ) {
    return "scheduled";
  }
  return "none";
}

function computeMedianTurnaroundHours(reports: OfficeReportItem[]): number | null {
  const durations: number[] = [];

  for (const r of reports) {
    const status = r.status.toLowerCase();
    if (status === "pending" || status === "rejected") continue;

    const createdMs = Date.parse(r.created_at);
    const updatedRaw = (r as { updated_at?: string | null }).updated_at;
    const updatedMs = updatedRaw ? Date.parse(updatedRaw) : Number.NaN;

    if (
      !Number.isNaN(createdMs) &&
      !Number.isNaN(updatedMs) &&
      updatedMs >= createdMs
    ) {
      durations.push((updatedMs - createdMs) / (1000 * 60 * 60));
    }
  }

  if (durations.length === 0) return null;
  durations.sort((a, b) => a - b);
  const mid = Math.floor(durations.length / 2);
  return durations.length % 2 === 0
    ? (durations[mid - 1] + durations[mid]) / 2
    : durations[mid];
}

function formatHoursLabel(hours: number | null): string {
  if (hours === null) return "—";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))}m`;
  if (hours < 48) return `${hours.toFixed(1)}h`;
  return `${(hours / 24).toFixed(1)}d`;
}

function isBulletinCurrentlyActive(
  bulletin: OcvasBulletin,
  nowMs: number
): boolean {
  if (bulletin.status !== "active") return false;
  if (!bulletin.expires_at) return true;
  const expMs = Date.parse(bulletin.expires_at);
  return Number.isNaN(expMs) || expMs > nowMs;
}

function buildTrendBuckets(
  validReports: OfficeReportItem[],
  dateRange: AnalyticsDateRange,
  topThreatName: string,
  nowMs: number
): TrendBucket[] {
  const bucketCount =
    dateRange === "7d" ? 7 : dateRange === "30d" ? 10 : 12;
  const spanDays =
    dateRange === "7d" ? 1 : dateRange === "30d" ? 3 : dateRange === "90d" ? 7 : 14;
  const bucketSpanMs = spanDays * DAY_MS;

  const formatter = new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
  });

  const buckets: TrendBucket[] = [];
  for (let i = bucketCount - 1; i >= 0; i--) {
    const endMs = nowMs - i * bucketSpanMs;
    const startMs = endMs - bucketSpanMs;
    buckets.push({
      key: `${startMs}-${endMs}`,
      label: formatter.format(new Date(endMs)),
      critical: 0,
      high: 0,
      moderateLow: 0,
      total: 0,
      topThreatCount: 0,
    });
  }

  for (const r of validReports) {
    const createdMs = Date.parse(r.created_at);
    if (Number.isNaN(createdMs)) continue;

    const ageMs = nowMs - createdMs;
    if (ageMs < 0) continue;

    const reverseIdx = Math.floor(ageMs / bucketSpanMs);
    const idx = bucketCount - 1 - reverseIdx;
    if (idx < 0 || idx >= buckets.length) continue;

    const bucket = buckets[idx];
    const sev = (r.ai_severity ?? "").toLowerCase();
    if (sev === "critical") {
      bucket.critical += 1;
    } else if (sev === "high") {
      bucket.high += 1;
    } else {
      bucket.moderateLow += 1;
    }
    bucket.total += 1;

    const threat = normalizeText(r.ai_classification);
    if (
      topThreatName &&
      threat.toLowerCase() === topThreatName.toLowerCase()
    ) {
      bucket.topThreatCount += 1;
    }
  }

  return buckets;
}

export function computeAnalyticsSummary(params: {
  allReports: OfficeReportItem[];
  filters: AnalyticsFilterState;
  spatialClusters: SpatialOutbreakCluster[];
  bulletins: OcvasBulletin[];
  nowMs?: number;
}): AnalyticsSummary {
  const {
    allReports,
    filters,
    spatialClusters,
    bulletins,
    nowMs = Date.now(),
  } = params;

  // distinct dropdown filter options across all non-rejected reports
  const barangaySet = new Set<string>();
  const cropSet = new Set<string>();
  for (const r of allReports) {
    if (r.status.toLowerCase() === "rejected") continue;
    const b = normalizeText(r.barangay);
    const c = normalizeText(r.crop_type);
    if (b) barangaySet.add(b);
    if (c) cropSet.add(c);
  }

  const { currentReports, previousReports } = filterReportsByScope(
    allReports,
    filters,
    nowMs
  );

  const rejectedReportsCount = currentReports.filter(
    (r) => r.status.toLowerCase() === "rejected"
  ).length;
  const validCurrent = currentReports.filter(
    (r) => r.status.toLowerCase() !== "rejected"
  );
  const validPrevious = previousReports.filter(
    (r) => r.status.toLowerCase() !== "rejected"
  );

  // active early warnings by normalized barangay and cluster_key
  const activeWarnings = bulletins.filter(
    (b) =>
      b.bulletin_type === "early_warning" &&
      isBulletinCurrentlyActive(b, nowMs)
  );
  const warnedBarangaySet = new Set<string>();
  const warnedClusterKeySet = new Set<string>();
  for (const w of activeWarnings) {
    if (w.cluster_key) warnedClusterKeySet.add(w.cluster_key);
    for (const brgy of w.target_barangays) {
      warnedBarangaySet.add(normalizeText(brgy).toLowerCase());
    }
  }

  // threat frequency map
  const threatCounts = new Map<string, number>();
  for (const r of validCurrent) {
    const threat = normalizeText(r.ai_classification) || "Unclassified Issue";
    threatCounts.set(threat, (threatCounts.get(threat) ?? 0) + 1);
  }
  const topThreatName =
    [...threatCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
    "None Recorded";

  // KPI 1: Active unresolved cases
  const isUnresolved = (r: OfficeReportItem) => {
    const s = r.status.toLowerCase();
    return s === "pending" || s === "under_review" || s === "verified" || s === "needs_info";
  };
  const activeCount = validCurrent.filter(isUnresolved).length;
  const prevActiveCount = validPrevious.filter(isUnresolved).length;
  const activeDiff = activeCount - prevActiveCount;

  // KPI 2: Median turnaround time
  const currentTurnaround = computeMedianTurnaroundHours(validCurrent);
  const prevTurnaround = computeMedianTurnaroundHours(validPrevious);
  const turnaroundDelta =
    currentTurnaround !== null && prevTurnaround !== null
      ? currentTurnaround - prevTurnaround
      : null;

  // KPI 3: 10-day revisit recovery rate
  let revisitTotal = 0;
  let revisitCompleted = 0;
  for (const r of validCurrent) {
    const state = parseRevisitState(r);
    if (state !== "none") {
      revisitTotal += 1;
      if (state === "completed") revisitCompleted += 1;
    }
  }
  const recoveryPct =
    revisitTotal > 0 ? Math.round((revisitCompleted / revisitTotal) * 100) : null;

  // KPI 4: Active spatial clusters lacking an active early warning
  const scopedClusters = spatialClusters.filter((sc) => {
    if (
      filters.barangay !== "all" &&
      !sc.barangays.some(
        (b) =>
          normalizeText(b).toLowerCase() ===
          normalizeText(filters.barangay).toLowerCase()
      )
    ) {
      return false;
    }
    if (
      filters.crop !== "all" &&
      !sc.crops.some(
        (c) =>
          normalizeText(c).toLowerCase() ===
          normalizeText(filters.crop).toLowerCase()
      )
    ) {
      return false;
    }
    return true;
  });

  const unwarnedClusters: UnwarnedClusterAlert[] = scopedClusters
    .filter((sc) => {
      if (warnedClusterKeySet.has(sc.id)) return false;
      const allCovered =
        sc.barangays.length > 0 &&
        sc.barangays.every((b) =>
          warnedBarangaySet.has(normalizeText(b).toLowerCase())
        );
      return !allCovered;
    })
    .map((sc) => {
      const topClusterThreat =
        sc.reports
          .map((r) => normalizeText(r.ai_classification))
          .find(Boolean) || "Confirmed Field Cluster";

      return {
        cluster: sc,
        barangaySummary: sc.barangays.map(formatBarangayLabel).join(", "),
        primaryThreat: topClusterThreat,
        cropsSummary:
          [...new Set(sc.crops.map(normalizeText).filter(Boolean))].join(", ") ||
          "Multiple Crops",
      };
    });

  // barangay hotspots
  const brgyMap = new Map<
    string,
    {
      total: number;
      critical: number;
      active: number;
      threats: Map<string, number>;
    }
  >();

  for (const r of validCurrent) {
    const brgy = normalizeText(r.barangay) || "Unspecified";
    const entry = brgyMap.get(brgy) ?? {
      total: 0,
      critical: 0,
      active: 0,
      threats: new Map<string, number>(),
    };
    entry.total += 1;
    if ((r.ai_severity ?? "").toLowerCase() === "critical") {
      entry.critical += 1;
    }
    if (isUnresolved(r)) {
      entry.active += 1;
    }
    const threat = normalizeText(r.ai_classification) || "Unclassified";
    entry.threats.set(threat, (entry.threats.get(threat) ?? 0) + 1);
    brgyMap.set(brgy, entry);
  }

  const maxBrgyReports = Math.max(
    1,
    ...[...brgyMap.values()].map((v) => v.total)
  );

  const barangayHotspots: BarangayHotspot[] = [...brgyMap.entries()]
    .map(([barangay, stats]) => {
      const topThreat =
        [...stats.threats.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ??
        "General Pest/Disease";
      return {
        barangay,
        displayLabel: formatBarangayLabel(barangay),
        totalReports: stats.total,
        criticalCount: stats.critical,
        activeCount: stats.active,
        topThreat,
        hasActiveWarning: warnedBarangaySet.has(barangay.toLowerCase()),
        sharePercent: Math.round((stats.total / maxBrgyReports) * 100),
      };
    })
    .sort((a, b) => b.totalReports - a.totalReports || b.criticalCount - a.criticalCount)
    .slice(0, 8);

  // crop vulnerability matrix
  const cropMap = new Map<
    string,
    {
      total: number;
      critical: number;
      threats: Map<string, number>;
    }
  >();

  for (const r of validCurrent) {
    const crop = normalizeText(r.crop_type) || "Unspecified Crop";
    const entry = cropMap.get(crop) ?? {
      total: 0,
      critical: 0,
      threats: new Map<string, number>(),
    };
    entry.total += 1;
    if ((r.ai_severity ?? "").toLowerCase() === "critical") {
      entry.critical += 1;
    }
    const threat = normalizeText(r.ai_classification) || "Unclassified";
    entry.threats.set(threat, (entry.threats.get(threat) ?? 0) + 1);
    cropMap.set(crop, entry);
  }

  const totalValidCount = Math.max(1, validCurrent.length);
  const cropVulnerabilities: CropVulnerabilityRow[] = [...cropMap.entries()]
    .map(([crop, stats]) => {
      const [primaryThreat, primaryThreatCount] =
        [...stats.threats.entries()].sort((a, b) => b[1] - a[1])[0] ?? [
          "Unclassified",
          0,
        ];
      return {
        crop,
        totalReports: stats.total,
        sharePercent: Math.round((stats.total / totalValidCount) * 100),
        primaryThreat,
        primaryThreatCount,
        criticalCount: stats.critical,
      };
    })
    .sort((a, b) => b.totalReports - a.totalReports)
    .slice(0, 6);

  const stageCounts = {
    pending: 0,
    under_review: 0,
    verified: 0,
    resolved: 0,
    rejected: 0,
  };

  for (const r of currentReports) {
    const st = r.status.toLowerCase();
    if (st === "pending") stageCounts.pending += 1;
    else if (st === "under_review" || st === "needs_info")
      stageCounts.under_review += 1;
    else if (st === "verified") stageCounts.verified += 1;
    else if (st === "resolved") stageCounts.resolved += 1;
    else if (st === "rejected") stageCounts.rejected += 1;
  }

  const pipelineBase = Math.max(1, currentReports.length);
  const pipelineStages: PipelineStageRow[] = [
    {
      key: "pending",
      label: "Pending Review",
      count: stageCounts.pending,
      percent: Math.round((stageCounts.pending / pipelineBase) * 100),
    },
    {
      key: "under_review",
      label: "Field Inspection / Info Needed",
      count: stageCounts.under_review,
      percent: Math.round((stageCounts.under_review / pipelineBase) * 100),
    },
    {
      key: "verified",
      label: "Verified Outbreak",
      count: stageCounts.verified,
      percent: Math.round((stageCounts.verified / pipelineBase) * 100),
    },
    {
      key: "resolved",
      label: "Resolved / Contained",
      count: stageCounts.resolved,
      percent: Math.round((stageCounts.resolved / pipelineBase) * 100),
    },
    {
      key: "rejected",
      label: "Rejected / Invalid",
      count: stageCounts.rejected,
      percent: Math.round((stageCounts.rejected / pipelineBase) * 100),
    },
  ];

  return {
    totalValidReports: validCurrent.length,
    rejectedReportsCount,
    topThreatName,
    kpis: {
      activeUnresolved: {
        value: activeCount,
        displayValue: String(activeCount),
        deltaLabel:
          filters.dateRange === "all"
            ? `${validCurrent.length} total cases`
            : activeDiff === 0
              ? "No change vs prev"
              : `${activeDiff > 0 ? "+" : ""}${activeDiff} vs prev`,
        deltaTone:
          filters.dateRange === "all" || activeDiff === 0
            ? "neutral"
            : activeDiff < 0
              ? "positive"
              : "negative",
        subtitle: "Pending, under review & verified",
      },
      avgTurnaroundHours: {
        value: currentTurnaround ?? 0,
        displayValue: formatHoursLabel(currentTurnaround),
        deltaLabel:
          turnaroundDelta === null
            ? "Median response time"
            : Math.abs(turnaroundDelta) < 0.2
              ? "Steady speed"
              : `${turnaroundDelta > 0 ? "+" : ""}${turnaroundDelta.toFixed(1)}h vs prev`,
        deltaTone:
          turnaroundDelta === null || Math.abs(turnaroundDelta) < 0.2
            ? "neutral"
            : turnaroundDelta < 0
              ? "positive"
              : "negative",
        subtitle: "Report submission to field action",
      },
      revisitRecoveryRate: {
        value: recoveryPct ?? 0,
        displayValue: recoveryPct !== null ? `${recoveryPct}%` : "N/A",
        deltaLabel:
          revisitTotal > 0
            ? `${revisitCompleted}/${revisitTotal} revisits closed`
            : "No 10d revisits logged",
        deltaTone:
          recoveryPct === null
            ? "neutral"
            : recoveryPct >= 70
              ? "positive"
              : "neutral",
        subtitle: "10-day post-treatment recovery",
      },
      unwarnedZones: {
        value: unwarnedClusters.length,
        displayValue: String(unwarnedClusters.length),
        deltaLabel:
          scopedClusters.length > 0
            ? `${scopedClusters.length} total active ${scopedClusters.length === 1 ? "zone" : "zones"}`
            : "0 active clusters",
        deltaTone: unwarnedClusters.length > 0 ? "negative" : "positive",
        subtitle: "Clusters without active warning",
      },
    },
    trendBuckets: buildTrendBuckets(
      validCurrent,
      filters.dateRange,
      topThreatName,
      nowMs
    ),
    barangayHotspots,
    cropVulnerabilities,
    pipelineStages,
    unwarnedClusters,
    availableBarangays: [...barangaySet].sort((a, b) => a.localeCompare(b)),
    availableCrops: [...cropSet].sort((a, b) => a.localeCompare(b)),
  };
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportAnalyticsCsv(
  reports: OfficeReportItem[],
  filters: AnalyticsFilterState
): void {
  const { currentReports } = filterReportsByScope(reports, filters);

  const headers = [
    "Report ID",
    "Date Reported",
    "Barangay",
    "Crop Type",
    "AI Classification",
    "Severity",
    "Status",
    "10-Day Revisit",
  ];

  const rows = currentReports.map((r) => [
    r.id,
    r.created_at,
    formatBarangayLabel(r.barangay ?? ""),
    normalizeText(r.crop_type),
    normalizeText(r.ai_classification),
    normalizeText(r.ai_severity),
    normalizeText(r.status),
    parseRevisitState(r),
  ]);

  const csvContent =
    "\uFEFF" +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(","))
      .join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const dateStamp = new Date().toISOString().slice(0, 10);
  const scopeSlug =
    filters.barangay !== "all"
      ? `-${filters.barangay.toLowerCase().replace(/\s+/g, "-")}`
      : "";

  link.href = url;
  link.setAttribute(
    "download",
    `ocvas-batangas-analytics${scopeSlug}-${filters.dateRange}-${dateStamp}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}