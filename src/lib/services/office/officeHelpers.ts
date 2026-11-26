import type {
  OfficeDashboardStats,
  OfficeReportItem,
  OutbreakMapCluster,
} from "./types";

export const PROBLEM_TYPE_LABELS: Record<string, string> = {
  pest: "Peste / Sakit sa Pananim",
  weather: "Pinsala dahil sa Panahon",
  water: "Problema sa Tubig / Patubig",
  other: "Iba pang Problema",
};

export const ASSISTANCE_TYPE_LABELS: Record<string, string> = {
  help: "Humingi ng Tulong",
  inspection: "Magpasuri ng Problema",
  information: "Humingi ng Impormasyon",
  unsure: "Hindi Tiyak",
};

export function formatCropList(crops: unknown): string {
  if (!Array.isArray(crops) || crops.length === 0) {
    return "Unspecified Crop";
  }

  return crops
    .map((crop) =>
      String(crop)
        .trim()
        .replace(/\b\w/g, (char) => char.toUpperCase()),
    )
    .join(", ");
}

export type ReportTimelineStatus =
  | "pending"
  | "under_review"
  | "needs_info"
  | "verified"
  | "rejected"
  | "resolved";

// checklist in expert but can be seen office
export interface ReportWorkflowStep {
  step: number;
  statusKey: ReportTimelineStatus;
  title: string;
  description: string;
}

export const EXPERT_WORKFLOW_STEPS: ReportWorkflowStep[] = [
  {
    step: 1,
    statusKey: "pending",
    title: "Report Received",
    description: "The agriculture office has received the submitted report.",
  },
  {
    step: 2,
    statusKey: "under_review",
    title: "Assigned & Under Field Review",
    description:
      "A field specialist has been assigned and is evaluating the reported crop issue.",
  },
  {
    step: 3,
    statusKey: "needs_info",
    title: "Additional Field Info Requested",
    description:
      "Follow-up details or on-site verification notes are being gathered.",
  },
  {
    step: 4,
    statusKey: "verified",
    title: "Field Condition Verified",
    description:
      "On-site validation is complete and the report is endorsed for OCVAS action.",
  },
  {
    step: 5,
    statusKey: "resolved",
    title: "Issue Resolved & Dispatched",
    description:
      "Government resource allocation and case handling have been completed.",
  },
];

export function computeOfficeStats(
  reports: OfficeReportItem[],
): OfficeDashboardStats {
  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const pendingReview = reports.filter((r) =>
    ["pending", "under_review", "needs_info"].includes(r.status.toLowerCase()),
  ).length;

  const verifiedApproved = reports.filter((r) =>
    ["verified", "resolved"].includes(r.status.toLowerCase()),
  ).length;

  const weeklyNew = reports.filter(
    (r) => new Date(r.created_at).getTime() >= oneWeekAgo,
  ).length;

  return {
    totalReports: reports.length,
    pendingReview,
    verifiedApproved,
    weeklyNew,
  };
}

export function buildOutbreakClusters(
  reports: OfficeReportItem[],
): OutbreakMapCluster[] {
  const grouped = new Map<string, OfficeReportItem[]>();

  for (const rep of reports) {
    const key = rep.barangay || "Batangas City";
    const existing = grouped.get(key) ?? [];
    existing.push(rep);
    grouped.set(key, existing);
  }

  return Array.from(grouped.entries())
    .slice(0, 5)
    .map(([barangay, items], i) => {
      const latest = items[0];
      const lat = latest.latitude ?? 13.7565 + i * 0.012;
      const lng = latest.longitude ?? 121.0583 + i * 0.014;

      const hasCritical = items.some(
        (x) => x.ai_severity.toLowerCase() === "critical",
      );
      const hasHigh = items.some((x) => x.ai_severity.toLowerCase() === "high");

      return {
        id: `CL-${i + 1}`,
        barangay,
        crop: latest.crop_type,
        issue: latest.category,
        severity: hasCritical ? "Critical" : hasHigh ? "High" : "Moderate",
        reportCount: items.length,
        coords: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
        latitude: lat,
        longitude: lng,
        status: latest.status,
      };
    });
}