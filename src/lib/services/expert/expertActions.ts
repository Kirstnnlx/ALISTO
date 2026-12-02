import { supabase } from "../../supabase";
import { parseExpertNotes, serializeExpertNotes } from "./expertHelpers";
import type { SaveExpertVerificationPayload } from "./types";

export const EXPERT_REPORT_CONFLICT_MESSAGE =
  "Modified by another user. Refresh and retry.";

export async function saveExpertFieldVerification(
  reportId: string,
  payload: SaveExpertVerificationPayload,
): Promise<string> {
  const now = new Date().toISOString();

  const nextStatus =
    payload.endorseForResources && payload.status !== "resolved"
      ? "verified"
      : payload.status;

  // claim optimistic version lock on incident_reports before modifying report_assessments
  let reportQuery = supabase
    .from("incident_reports")
    .update({
      status: nextStatus,
      updated_at: now,
    })
    .eq("id", reportId);

  if (payload.expectedUpdatedAt) {
    reportQuery = reportQuery.eq("updated_at", payload.expectedUpdatedAt);
  }

  const { data: lockedRows, error: reportError } =
    await reportQuery.select("id");

  if (reportError) {
    throw new Error(
      `Failed to sync verification status to OCVAS: ${reportError.message}`,
    );
  }

  if (!lockedRows || lockedRows.length === 0) {
    throw new Error(EXPERT_REPORT_CONFLICT_MESSAGE);
  }

  // safe to persist assessment notes & revisit schedule
  const { data: existing } = await supabase
    .from("report_assessments")
    .select("expert_notes")
    .eq("report_id", reportId)
    .maybeSingle();

  const prevParsed = parseExpertNotes(existing?.expert_notes);
  const nextParsed = parseExpertNotes(
    payload.expertNotes,
    payload.revisitDate,
  );

  const hasFindingsNow = Boolean(
    nextParsed.findings.trim() || nextParsed.recommendedAction.trim(),
  );

  const stampedNotes = serializeExpertNotes({
    ...nextParsed,
    assignedAt: nextParsed.assignedAt || prevParsed.assignedAt,
    unassignedNote: nextParsed.unassignedNote || prevParsed.unassignedNote,
    rejectionReason: nextParsed.rejectionReason || prevParsed.rejectionReason,
    findingsLoggedAt: hasFindingsNow
      ? prevParsed.findingsLoggedAt || now
      : undefined,
    revisitCompletedAt:
      nextParsed.followUpStatus === "Follow-Up Completed"
        ? prevParsed.revisitCompletedAt || now
        : undefined,
    endorsedAt:
      payload.endorseForResources ||
      ["verified", "resolved"].includes(nextStatus.toLowerCase())
        ? prevParsed.endorsedAt || now
        : undefined,
  });

  const { error: assessError } = await supabase
    .from("report_assessments")
    .update({
      expert_notes: stampedNotes,
      revisit_date: payload.revisitDate || null,
      updated_at: now,
    })
    .eq("report_id", reportId);

  if (assessError) {
    throw new Error(
      `Failed to save field validation notes: ${assessError.message}`,
    );
  }

  return now;
}