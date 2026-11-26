import { supabase } from "../../supabase";
import type { SaveExpertVerificationPayload } from "./types";

export async function saveExpertFieldVerification(
  reportId: string,
  payload: SaveExpertVerificationPayload
): Promise<void> {
  const now = new Date().toISOString();

  const { error: assessError } = await supabase
    .from("report_assessments")
    .update({
      expert_notes: payload.expertNotes,
      revisit_date: payload.revisitDate || null,
      updated_at: now,
    })
    .eq("report_id", reportId);

  if (assessError) {
    throw new Error(
      `Failed to save field validation notes: ${assessError.message}`
    );
  }

  const nextStatus =
    payload.endorseForResources && payload.status !== "resolved"
      ? "verified"
      : payload.status;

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