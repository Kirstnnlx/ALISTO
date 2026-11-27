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

// this is for farmers website
export const REPORT_WORKFLOW_STEPS: ReportWorkflowStep[] = [
  {
    step: 1,
    statusKey: "pending",
    title: "Report Received",
    description: "The agriculture office has received the submitted report.",
  },
  {
    step: 2,
    statusKey: "under_review",
    title: "Under Expert Review",
    description:
      "A field specialist is currently evaluating the reported crop issue.",
  },
  {
    step: 3,
    statusKey: "needs_info",
    title: "Expert Dispatched",
    description:
      "A field specialist is heading to the farm location for an on-site inspection.",
  },
  {
    step: 4,
    statusKey: "verified",
    title: "Action in Progress",
    description:
      "On-site assessment and necessary agricultural assistance are currently underway.",
  },
  {
    step: 5,
    statusKey: "resolved",
    title: "Issue Resolved",
    description:
      "Field intervention and case handling for the reported problem have been completed.",
  },
];

export const OFFICE_WORKFLOW_STEPS: readonly {
  step: number;
  statusKey: ReportTimelineStatus;
  title: string;
  description: string;
}[] = [
  {
    step: 1,
    statusKey: "pending",
    title: "Report Received & Assesment",
    description:
      "Incident logged in the OCVAS queue and awaiting initial severity confirmation.",
  },
  {
    step: 2,
    statusKey: "under_review",
    title: "Specialist Assigned",
    description:
      "Assigned to a Field Expert for desk review and verification scheduling.",
  },
  {
    step: 3,
    statusKey: "needs_info",
    title: "On-Site Inspection Underway",
    description:
      "Field Expert dispatched to the farm location for physical crop assessment.",
  },
  {
    step: 4,
    statusKey: "verified",
    title: "Findings Validated & Ready for Release",
    description:
      "On-site diagnosis confirmed; ready for OCVAS government resource allocation.",
  },
  {
    step: 5,
    statusKey: "resolved",
    title: "Resource Dispatched & Case Resolved",
    description:
      "Approved inputs released to the farmer and incident record closed.",
  },
] as const;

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

export function formatAuditDateTime(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const datePart = date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Manila",
  });
  const timePart = date.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Manila",
  });

  return `${datePart} • ${timePart}`;
}

export function formatAuditDateOnly(dateStr?: string | null): string {
  if (!dateStr) return "";
  // Append T00:00:00 so YYYY-MM-DD parses in local time without shifting a day
  const date = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}