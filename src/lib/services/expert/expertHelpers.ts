import {
  EXPERT_WORKFLOW_STEPS,
  type ReportTimelineStatus,
} from "../office/officeHelpers";
import type { ExpertAssignedCase } from "./types";

const STAGE_INDEX: Record<string, number> = {
  pending: 1,
  under_review: 2,
  needs_info: 3,
  verified: 4,
  resolved: 5,
  rejected: 1,
};

export function getCaseStageIndex(status: string): number {
  return STAGE_INDEX[status.toLowerCase()] ?? 2;
}

export function getCaseChecklistProgress(item: ExpertAssignedCase) {
  const stageIdx = getCaseStageIndex(item.status);
  const steps = EXPERT_WORKFLOW_STEPS.map((s) => ({
    ...s,
    done:
      s.step <= stageIdx ||
      (s.step === 3 && Boolean(item.expert_notes.trim())),
  }));

  const completedCount = steps.filter((s) => s.done).length;
  const percent = Math.round((completedCount / steps.length) * 100);

  return {
    steps,
    completedCount,
    totalCount: steps.length,
    percent,
    currentStatusKey: (EXPERT_WORKFLOW_STEPS[stageIdx - 1]?.statusKey ??
      "under_review") as ReportTimelineStatus,
  };
}

export function addDaysToIsoDate(baseDateStr?: string | null, days = 10): string {
  const base = baseDateStr ? new Date(baseDateStr) : new Date();
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date();
    fallback.setDate(fallback.getDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}