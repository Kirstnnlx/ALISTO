import type { ReportTimelineStatus } from "../office/officeHelpers";
import type { ExpertAssignedCase, FollowUpStatus } from "./types";

export interface ExpertWorkflowStep {
  step: number;
  statusKey: ReportTimelineStatus;
  title: string;
  description: string;
  owner: "office" | "expert" | "shared";
}

export const EXPERT_FIELD_STEPS: readonly ExpertWorkflowStep[] = [
  {
    step: 1,
    statusKey: "pending",
    title: "1. Case Intake & OCVAS Triage",
    description:
      "Report received by OCVAS Office and logged into the Batangas City queue.",
    owner: "office",
  },
  {
    step: 2,
    statusKey: "under_review",
    title: "2. Assigned to Your Field Queue",
    description:
      "Routed to you for desk photo review and farm visit scheduling.",
    owner: "office",
  },
  {
    step: 3,
    statusKey: "needs_info",
    title: "3. On-Site Farm Visit & Inspection",
    description:
      "Visit the farm location, inspect affected crops on-site, and log field findings.",
    owner: "expert",
  },
  {
    step: 4,
    statusKey: "verified",
    title: "4. Field Findings Validated & Endorsed",
    description:
      "Confirm on-site diagnosis and endorse the report to OCVAS for resource release.",
    owner: "expert",
  },
  {
    step: 5,
    statusKey: "resolved",
    title: "5. OCVAS Resource Dispatch & Closure",
    description:
      "Approved farm inputs released by OCVAS and case closed (track 10-day revisit if scheduled).",
    owner: "office",
  },
] as const;

const STAGE_INDEX: Record<string, number> = {
  pending: 1,
  under_review: 2,
  needs_info: 3,
  verified: 4,
  resolved: 5,
  rejected: 1,
};

export interface ParsedExpertNotes {
  findings: string;
  recommendedAction: string;
  followUpNotes: string;
  followUpStatus: FollowUpStatus;
  rejectionReason?: string;
  assignedAt?: string;
  unassignedNote?: string;
  findingsLoggedAt?: string;
  revisitCompletedAt?: string;
  endorsedAt?: string;
}

const ACTION_MARKER = "\n\n[Recommended Action]:\n";
const STATUS_MARKER = "\n\n[10-Day Revisit Status]:\n";
const FOLLOWUP_MARKER = "\n\n[10-Day Revisit Note]:\n";
const REJECTION_PREFIX = "[OCVAS Rejection Reason]:";
const ASSIGNED_AT_PREFIX = "[Expert Assigned At]:";
const UNASSIGNED_PREFIX = "[OCVAS Unassigned]:";
const FINDINGS_AT_PREFIX = "[Expert Findings At]:";
const REVISIT_DONE_AT_PREFIX = "[Revisit Completed At]:";
const ENDORSED_AT_PREFIX = "[Expert Endorsed At]:";

export function parseExpertNotes(
  raw: string | null | undefined,
  revisitDate?: string | null
): ParsedExpertNotes {
  const defaultStatus: FollowUpStatus = revisitDate
    ? "Scheduled (+10 Days)"
    : "Not Required";

  const text = (raw || "").trim();
  if (!text) {
    return {
      findings: "",
      recommendedAction: "",
      followUpNotes: "",
      followUpStatus: defaultStatus,
      rejectionReason: "",
    };
  }

  let findingsPart = text;
  let actionPart = "";
  let followUpPart = "";
  let statusPart: FollowUpStatus = defaultStatus;

  const stripLineTag = (prefix: string): string => {
    const lines = findingsPart.split("\n");
    let extracted = "";
    const kept = lines.filter((line) => {
      if (line.trim().startsWith(prefix)) {
        extracted = line.trim().slice(prefix.length).trim();
        return false;
      }
      return true;
    });
    findingsPart = kept.join("\n").trim();
    return extracted;
  };

  const assignedAt = stripLineTag(ASSIGNED_AT_PREFIX);
  const unassignedNote = stripLineTag(UNASSIGNED_PREFIX);
  const endorsedAt = stripLineTag(ENDORSED_AT_PREFIX);
  const revisitCompletedAt = stripLineTag(REVISIT_DONE_AT_PREFIX);
  const findingsLoggedAt = stripLineTag(FINDINGS_AT_PREFIX);
  const rejectionPart = stripLineTag(REJECTION_PREFIX);

  const followUpIdx = findingsPart.indexOf(FOLLOWUP_MARKER);
  if (followUpIdx !== -1) {
    followUpPart = findingsPart
      .slice(followUpIdx + FOLLOWUP_MARKER.length)
      .trim();
    findingsPart = findingsPart.slice(0, followUpIdx).trim();
  }

  const statusIdx = findingsPart.indexOf(STATUS_MARKER);
  if (statusIdx !== -1) {
    const rawStatus = findingsPart
      .slice(statusIdx + STATUS_MARKER.length)
      .trim();
    if (
      rawStatus === "Not Required" ||
      rawStatus === "Scheduled (+10 Days)" ||
      rawStatus === "Follow-Up Completed"
    ) {
      statusPart = rawStatus;
    }
    findingsPart = findingsPart.slice(0, statusIdx).trim();
  }

  const actionIdx = findingsPart.indexOf(ACTION_MARKER);
  if (actionIdx !== -1) {
    actionPart = findingsPart.slice(actionIdx + ACTION_MARKER.length).trim();
    findingsPart = findingsPart.slice(0, actionIdx).trim();
  }

  return {
    findings: findingsPart,
    recommendedAction: actionPart,
    followUpNotes: followUpPart,
    followUpStatus: statusPart,
    rejectionReason: rejectionPart,
    assignedAt,
    unassignedNote,
    findingsLoggedAt,
    revisitCompletedAt,
    endorsedAt,
  };
}

export function serializeExpertNotes(parts: ParsedExpertNotes): string {
  const sections: string[] = [];

  if (parts.findings.trim()) {
    sections.push(parts.findings.trim());
  }
  if (parts.recommendedAction.trim()) {
    sections.push(`[Recommended Action]:\n${parts.recommendedAction.trim()}`);
  }
  if (parts.followUpStatus && parts.followUpStatus !== "Not Required") {
    sections.push(`[10-Day Revisit Status]:\n${parts.followUpStatus}`);
  }
  if (parts.followUpNotes.trim()) {
    sections.push(`[10-Day Revisit Note]:\n${parts.followUpNotes.trim()}`);
  }
  if (parts.rejectionReason?.trim()) {
    sections.push(`${REJECTION_PREFIX} ${parts.rejectionReason.trim()}`);
  }
  if (parts.unassignedNote?.trim()) {
    sections.push(`${UNASSIGNED_PREFIX} ${parts.unassignedNote.trim()}`);
  }
  if (parts.assignedAt?.trim()) {
    sections.push(`${ASSIGNED_AT_PREFIX} ${parts.assignedAt.trim()}`);
  }
  if (parts.findingsLoggedAt?.trim()) {
    sections.push(`${FINDINGS_AT_PREFIX} ${parts.findingsLoggedAt.trim()}`);
  }
  if (parts.revisitCompletedAt?.trim()) {
    sections.push(`${REVISIT_DONE_AT_PREFIX} ${parts.revisitCompletedAt.trim()}`);
  }
  if (parts.endorsedAt?.trim()) {
    sections.push(`${ENDORSED_AT_PREFIX} ${parts.endorsedAt.trim()}`);
  }

  return sections.join("\n\n");
}

export function getCaseStageIndex(status: string): number {
  return STAGE_INDEX[status.toLowerCase()] ?? 2;
}

export function getCaseChecklistProgress(item: ExpertAssignedCase) {
  const stageIdx = Math.max(2, getCaseStageIndex(item.status));

  const steps = EXPERT_FIELD_STEPS.map((s) => ({
    ...s,
    done: s.step <= stageIdx,
  }));

  const completedCount = steps.filter((s) => s.done).length;
  const percent = Math.round((completedCount / steps.length) * 100);

  return {
    steps,
    completedCount,
    totalCount: steps.length,
    percent,
    currentStatusKey: (EXPERT_FIELD_STEPS[stageIdx - 1]?.statusKey ??
      "under_review") as ReportTimelineStatus,
  };
}

export function addDaysToIsoDate(
  baseDateStr?: string | null,
  days = 10
): string {
  const base = baseDateStr ? new Date(baseDateStr) : new Date();
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}