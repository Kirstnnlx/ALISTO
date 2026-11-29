import { supabase } from "../../supabase";
import { parseExpertNotes, serializeExpertNotes } from "./expertHelpers";
import type { SaveExpertVerificationPayload } from "./types";

export async function saveExpertFieldVerification(
  reportId: string,
  payload: SaveExpertVerificationPayload
): Promise<void> {
  const now = new Date().toISOString();

  const { data: existing } = await supabase
    .from("report_assessments")
    .select("expert_notes")
    .eq("report_id", reportId)
    .maybeSingle();

  const prevParsed = parseExpertNotes(existing?.expert_notes);
  const nextParsed = parseExpertNotes(
    payload.expertNotes,
    payload.revisitDate
  );

  const nextStatus =
    payload.endorseForResources && payload.status !== "resolved"
      ? "verified"
      : payload.status;

  const hasFindingsNow = Boolean(
    nextParsed.findings.trim() || nextParsed.recommendedAction.trim()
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
      `Failed to save field validation notes: ${assessError.message}`
    );
  }

  const { error: reportError } = await supabase
    .from("incident_reports")
    .update({
      status: nextStatus,
      updated_at: now,
    })
    .eq("id", reportId);

  if (reportError) {
    throw new Error(
      `Failed to sync verification status to OCVAS: ${reportError.message}`
    );
  }
}