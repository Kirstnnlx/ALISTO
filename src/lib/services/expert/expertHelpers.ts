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
    title: "1. Case Intake & OCVAS Assignment",
    description:
      "Report logged by OCVAS Office and routed to your field verification queue.",
    owner: "office",
  },
  {
    step: 2,
    statusKey: "under_review",
    title: "2. Desk & Photo Evidence Review",
    description:
      "Review farmer's submitted crop photos, problem category, and farm GPS pin.",
    owner: "expert",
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
    title: "5. Resource Released & Case Closed",
    description:
      "OCVAS assistance dispatched and case closed (track 10-day revisit if scheduled).",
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
}

const ACTION_MARKER = "\n\n[Recommended Action]:\n";
const STATUS_MARKER = "\n\n[10-Day Revisit Status]:\n";
const FOLLOWUP_MARKER = "\n\n[10-Day Revisit Note]:\n";
const REJECTION_PREFIX = "[OCVAS Rejection Reason]:";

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
  let rejectionPart = "";

  // Extract [OCVAS Rejection Reason]: ... whether at the start or appended after \n\n
  const rejectionInlineMarker = `\n\n${REJECTION_PREFIX}`;
  const rejectionInlineIdx = findingsPart.indexOf(rejectionInlineMarker);
  if (rejectionInlineIdx !== -1) {
    rejectionPart = findingsPart
      .slice(rejectionInlineIdx + rejectionInlineMarker.length)
      .trim();
    findingsPart = findingsPart.slice(0, rejectionInlineIdx).trim();
  } else if (findingsPart.startsWith(REJECTION_PREFIX)) {
    rejectionPart = findingsPart.slice(REJECTION_PREFIX.length).trim();
    findingsPart = "";
  }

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

  return sections.join("\n\n");
}

export function getCaseStageIndex(status: string): number {
  return STAGE_INDEX[status.toLowerCase()] ?? 2;
}

export function getCaseChecklistProgress(item: ExpertAssignedCase) {
  const stageIdx = getCaseStageIndex(item.status);
  const { findings } = parseExpertNotes(item.expert_notes, item.revisit_date);

  const steps = EXPERT_FIELD_STEPS.map((s) => ({
    ...s,
    done: s.step <= stageIdx || (s.step === 3 && Boolean(findings.trim())),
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