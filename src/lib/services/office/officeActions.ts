import { supabase } from "../../supabase";

export async function updateReportStatus(
  reportId: string,
  status: string,
): Promise<void> {
  const { error } = await supabase
    .from("incident_reports")
    .update({
      status,
      updated_at: new Date().toISOString(),
    })
    .eq("id", reportId);

  if (error) {
    throw new Error(`Failed to update report status: ${error.message}`);
  }
}

export async function assignExpertToReport(
  reportId: string,
  expertId: string | null,
  officerId?: string,
): Promise<void> {
  const { error: assessmentError } = await supabase
    .from("report_assessments")
    .upsert(
      {
        report_id: reportId,
        assigned_expert_id: expertId,
        reviewed_by: officerId ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "report_id" },
    );

  if (assessmentError) {
    throw new Error(`Failed to assign expert: ${assessmentError.message}`);
  }

  if (expertId) {
    await updateReportStatus(reportId, "in_field");
  }
}

export async function confirmReportSeverity(
  reportId: string,
  confirmedSeverity: "Critical" | "High" | "Moderate",
  officerId?: string,
): Promise<void> {
  const { error } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      confirmed_severity: confirmedSeverity,
      severity_confirmed: true,
      reviewed_by: officerId ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "report_id" },
  );

  if (error) {
    throw new Error(`Failed to confirm severity: ${error.message}`);
  }
}

export async function saveFieldValidation(
  reportId: string,
  payload: {
    expertNotes: string;
    revisitDate: string | null;
    status: string;
  },
): Promise<void> {
  const { error: assessErr } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      expert_notes: payload.expertNotes,
      revisit_date: payload.revisitDate || null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "report_id" },
  );

  if (assessErr) {
    throw new Error(`Failed to save field validation: ${assessErr.message}`);
  }

  await updateReportStatus(reportId, payload.status);
}

export async function saveResourceDispatch(
  reportId: string,
  endorsedResources: string[],
  officerId?: string,
): Promise<void> {
  const { error } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      endorsed_resources: endorsedResources,
      reviewed_by: officerId ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "report_id" },
  );

  if (error) {
    throw new Error(`Failed to save resource dispatch: ${error.message}`);
  }
}