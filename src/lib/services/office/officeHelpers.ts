import type {
  OfficeDashboardStats,
  OfficeReportItem,
  OutbreakMapCluster,
} from "./types";
import { resolveBarangayCoords } from "../../../data/barangays";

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

// checklist in office website
export const OFFICE_WORKFLOW_STEPS: readonly {
  step: number;
  statusKey: ReportTimelineStatus;
  title: string;
  description: string;
}[] = [
  {
    step: 1,
    statusKey: "pending",
    title: "Report Received & Assessment",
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

export function isValidSurveillanceReport(report: OfficeReportItem): boolean {
  const status = report.status.toLowerCase();
  if (status === "rejected") return false;

  const cls = (report.ai_classification ?? "").toLowerCase();
  if (cls.includes("unrelated") || cls.includes("invalid attachment")) {
    return false;
  }

  return true;
}

export function buildOutbreakClusters(
  reports: OfficeReportItem[],
): OutbreakMapCluster[] {
  const grouped = new Map<
    string,
    { label: string; items: OfficeReportItem[] }
  >();

  for (const rep of reports) {
    if (!isValidSurveillanceReport(rep)) continue;

    const rawLabel = (rep.barangay || "Batangas City").trim();
    const key = rawLabel.replace(/^brgy\.?\s+/i, "").toLowerCase();

    const existing = grouped.get(key);
    if (existing) {
      existing.items.push(rep);
    } else {
      grouped.set(key, { label: rawLabel, items: [rep] });
    }
  }

  const severityRank: Record<OutbreakMapCluster["severity"], number> = {
    Critical: 3,
    High: 2,
    Moderate: 1,
  };

  return Array.from(grouped.values())
    .map(({ label, items }, i) => {
      const latest = items[0];
      const [fallbackLat, fallbackLng] = resolveBarangayCoords(label);
      const lat = latest.latitude ?? fallbackLat;
      const lng = latest.longitude ?? fallbackLng;

      const hasCritical = items.some(
        (x) => x.ai_severity.toLowerCase() === "critical",
      );
      const hasHigh = items.some((x) => x.ai_severity.toLowerCase() === "high");

      const severity: OutbreakMapCluster["severity"] = hasCritical
        ? "Critical"
        : hasHigh
          ? "High"
          : "Moderate";

      return {
        id: `CL-${i + 1}`,
        barangay: label,
        crop: latest.crop_type,
        issue: latest.category,
        severity,
        reportCount: items.length,
        coords: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
        latitude: lat,
        longitude: lng,
        status: latest.status,
      };
    })
    .sort((a, b) => {
      const rankDiff = severityRank[b.severity] - severityRank[a.severity];
      if (rankDiff !== 0) return rankDiff;
      return b.reportCount - a.reportCount;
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
  const date = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export interface AuditTrailEntry {
  id: string;
  actorRole: "Farmer" | "OCVAS Office" | "Field Expert";
  actorName: string;
  title: string;
  detail: string;
  timestamp: string;
  tone: "neutral" | "info" | "success" | "danger";
}

export function buildReportAuditTrail(
  report: OfficeReportItem,
  expertName?: string | null,
): AuditTrailEntry[] {
  const entries: AuditTrailEntry[] = [];
  const status = report.status.toLowerCase();
  const notes = report.expert_notes ?? "";

  const extractTag = (prefix: string): string => {
    const match = notes.match(
      new RegExp(`${prefix.replace(/[[\]]/g, "\\$&")}\\s*([^\\n]+)`),
    );
    return match?.[1]?.trim() ?? "";
  };

  const endorsedResourceObj =
    report.endorsed_resources &&
    !Array.isArray(report.endorsed_resources) &&
    typeof report.endorsed_resources === "object"
      ? report.endorsed_resources
      : null;

  const endorsedResourceAt = endorsedResourceObj?.endorsed_at;

  const fallbackTimestamp = formatAuditDateTime(
    report.updated_at || report.assessment_updated_at || report.created_at,
  );
  const triageTimestamp = formatAuditDateTime(
    report.assessment_updated_at || report.created_at,
  );
  const findingsTimestamp =
    formatAuditDateTime(extractTag("[Expert Findings At]:")) ||
    fallbackTimestamp;
  const revisitDoneTimestamp =
    formatAuditDateTime(extractTag("[Revisit Completed At]:")) ||
    (report.revisit_date
      ? formatAuditDateOnly(report.revisit_date)
      : fallbackTimestamp);
  const expertEndorsedTimestamp =
    formatAuditDateTime(extractTag("[Expert Endorsed At]:")) ||
    findingsTimestamp;
  const closureTimestamp =
    formatAuditDateTime(endorsedResourceAt) || fallbackTimestamp;

  // 1. Farmer Submission
  entries.push({
    id: "farmer-intake",
    actorRole: "Farmer",
    actorName: report.farmer_name || "Registered Farmer",
    title: "Incident Report Submitted",
    detail: `Submitted ${report.category} report for ${report.crop_type} in Brgy. ${report.barangay}.`,
    timestamp: formatAuditDateTime(report.created_at),
    tone: "neutral",
  });

  // 2. OCVAS Severity Confirmation
  if (report.severity_confirmed) {
    entries.push({
      id: "ocvas-severity",
      actorRole: "OCVAS Office",
      actorName: "OCVAS Desk Officer",
      title: `Severity Confirmed: ${report.ai_severity}`,
      detail: `Verified preliminary AI classification and set official priority level to ${report.ai_severity}.`,
      timestamp: triageTimestamp,
      tone: "info",
    });
  }

  // 3. OCVAS Specialist Unassignment (if previously unassigned before inspection)
  const unassignedDetail = extractTag("[OCVAS Unassigned]:");
  if (unassignedDetail) {
    entries.push({
      id: "ocvas-unassigned",
      actorRole: "OCVAS Office",
      actorName: "OCVAS Desk Officer",
      title: "Field Specialist Unassigned",
      detail: unassignedDetail,
      timestamp: triageTimestamp,
      tone: "neutral",
    });
  }

  // 4. OCVAS Specialist Assignment
  if (report.assigned_expert_id) {
    entries.push({
      id: "ocvas-assign",
      actorRole: "OCVAS Office",
      actorName: "OCVAS Desk Officer",
      title: "Field Specialist Assigned",
      detail: `Dispatched to ${expertName || "Assigned Field Specialist"} for on-site verification.`,
      timestamp: triageTimestamp,
      tone: "info",
    });
  }

  // 5. Field Expert On-Site Findings & Recommended Action
  const cleanSummary = notes
    .split("\n\n[")[0]
    .replace(
      /^\[(OCVAS Rejection Reason|OCVAS Unassigned|Expert Findings At|Revisit Completed At|Expert Endorsed At)\]:[\s\S]*/i,
      "",
    )
    .replace(/\n\[OCVAS Unassigned\]:[^\n]*/g, "")
    .trim();

  if (cleanSummary) {
    entries.push({
      id: "expert-findings",
      actorRole: "Field Expert",
      actorName: expertName || "Field Verifier",
      title: "On-Site Inspection Findings Logged",
      detail: cleanSummary,
      timestamp: findingsTimestamp,
      tone: "info",
    });
  }

  // 6. Field Expert 10-Day Revisit Status
  if (notes.includes("Follow-Up Completed")) {
    const followUpNoteMatch = notes.match(
      /\[10-Day Revisit Note\]:\s*([\s\S]*?)(?=\n\n\[|$)/,
    );
    entries.push({
      id: "expert-revisit-done",
      actorRole: "Field Expert",
      actorName: expertName || "Field Verifier",
      title: "10-Day Follow-Up Revisit Completed",
      detail:
        followUpNoteMatch?.[1]?.trim() ||
        `Post-treatment field inspection completed${
          report.revisit_date
            ? ` (${formatAuditDateOnly(report.revisit_date)})`
            : ""
        }.`,
      timestamp: revisitDoneTimestamp,
      tone: "success",
    });
  } else if (
    report.revisit_date ||
    notes.includes("Scheduled (+10 Days)")
  ) {
    entries.push({
      id: "expert-revisit-scheduled",
      actorRole: "Field Expert",
      actorName: expertName || "Field Verifier",
      title: "10-Day Follow-Up Revisit Scheduled",
      detail: `Scheduled return visit for ${
        formatAuditDateOnly(report.revisit_date) || "+10 days post-inspection"
      }.`,
      timestamp: findingsTimestamp,
      tone: "info",
    });
  }

  // 7. Field Expert Validation & Resource Endorsement
  if (["verified", "resolved"].includes(status)) {
    entries.push({
      id: "expert-endorsed",
      actorRole: "Field Expert",
      actorName: expertName || "Field Verifier",
      title: "Field Findings Validated & Endorsed",
      detail:
        "Confirmed on-site diagnosis and endorsed report for OCVAS case resolution.",
      timestamp: expertEndorsedTimestamp,
      tone: "success",
    });
  }

  // 8. Final OCVAS Closure (Resolved or Rejected)
  if (status === "resolved") {
    const isAdvisoryClosure = endorsedResourceObj?.approved_resource?.includes(
      "Advisory / Inspection Only",
    );

    entries.push({
      id: "ocvas-resolved",
      actorRole: "OCVAS Office",
      actorName: "OCVAS Desk Officer",
      title: isAdvisoryClosure
        ? "Case Closed (Advisory / Inspection Only)"
        : "Resource Dispatched & Case Resolved",
      detail: isAdvisoryClosure
        ? "Closed with technical advisory / field inspection only (no physical inputs required)."
        : "Approved government agricultural assistance released to farmer and incident closed.",
      timestamp: closureTimestamp,
      tone: "success",
    });
  } else if (status === "rejected") {
    const rejectionMatch = notes.match(
      /\[OCVAS Rejection Reason\]:\s*([\s\S]*?)(?=\n\n\[|$)/,
    );
    entries.push({
      id: "ocvas-rejected",
      actorRole: "OCVAS Office",
      actorName: "OCVAS Desk Officer",
      title: "Report Rejected & Closed",
      detail:
        rejectionMatch?.[1]?.trim() ||
        "Closed by OCVAS Office during administrative triage.",
      timestamp: closureTimestamp,
      tone: "danger",
    });
  }

  return entries;
}