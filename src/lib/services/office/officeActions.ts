import { supabase } from "../../supabase";

export const REPORT_CONFLICT_MESSAGE =
  "Modified by another user. Refresh and retry.";

async function claimReportVersionLock(
  reportId: string,
  expectedUpdatedAt?: string | null,
  patch: Record<string, unknown> = {},
): Promise<string> {
  const now = new Date().toISOString();

  let query = supabase
    .from("incident_reports")
    .update({
      ...patch,
      updated_at: now,
    })
    .eq("id", reportId);

  if (expectedUpdatedAt) {
    query = query.eq("updated_at", expectedUpdatedAt);
  }

  const { data, error } = await query.select("id");

  if (error) {
    throw new Error(`Failed to update report: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error(REPORT_CONFLICT_MESSAGE);
  }

  return now;
}

export async function updateReportStatus(
  reportId: string,
  status: string,
  expectedUpdatedAt?: string | null,
): Promise<string> {
  return claimReportVersionLock(reportId, expectedUpdatedAt, { status });
}

export async function assignExpertToReport(
  reportId: string,
  expertId: string | null,
  officerId?: string,
  expectedUpdatedAt?: string | null,
): Promise<string> {
  const now = await claimReportVersionLock(
    reportId,
    expectedUpdatedAt,
    expertId ? { status: "under_review" } : {},
  );

  const { data: existing } = await supabase
    .from("report_assessments")
    .select("expert_notes")
    .eq("report_id", reportId)
    .maybeSingle();

  const cleanedNotes = (existing?.expert_notes ?? "")
    .split("\n")
    .filter(
      (line: string) =>
        !line.startsWith("[Expert Assigned At]:") &&
        !line.startsWith("[OCVAS Unassigned]:"),
    )
    .join("\n")
    .trim();

  const updatedNotes = expertId
    ? [cleanedNotes, `[Expert Assigned At]: ${now}`].filter(Boolean).join("\n")
    : cleanedNotes || null;

  const { error: assessmentError } = await supabase
    .from("report_assessments")
    .upsert(
      {
        report_id: reportId,
        assigned_expert_id: expertId,
        expert_notes: updatedNotes,
        reviewed_by: officerId ?? null,
        updated_at: now,
      },
      { onConflict: "report_id" },
    );

  if (assessmentError) {
    throw new Error(`Failed to assign expert: ${assessmentError.message}`);
  }

  return now;
}

export async function confirmReportSeverity(
  reportId: string,
  confirmedSeverity: "Critical" | "High" | "Moderate" | "Low",
  officerId?: string,
  expectedUpdatedAt?: string | null,
): Promise<string> {
  const now = await claimReportVersionLock(reportId, expectedUpdatedAt);

  const { error } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      confirmed_severity: confirmedSeverity,
      severity_confirmed: true,
      reviewed_by: officerId ?? null,
      updated_at: now,
    },
    { onConflict: "report_id" },
  );

  if (error) {
    throw new Error(`Failed to confirm severity: ${error.message}`);
  }

  return now;
}

export async function saveFieldValidation(
  reportId: string,
  payload: {
    expertNotes: string;
    revisitDate: string | null;
    status: string;
    expectedUpdatedAt?: string | null;
  },
): Promise<string> {
  const now = await claimReportVersionLock(
    reportId,
    payload.expectedUpdatedAt,
    { status: payload.status },
  );

  const { error: assessErr } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      expert_notes: payload.expertNotes,
      revisit_date: payload.revisitDate || null,
      updated_at: now,
    },
    { onConflict: "report_id" },
  );

  if (assessErr) {
    throw new Error(`Failed to save field validation: ${assessErr.message}`);
  }

  return now;
}

export async function dispatchReportResource(
  reportId: string,
  payload: {
    approvedResource: string;
    fulfillmentMethod: string;
    releaseDate: string;
    officerId?: string;
    expectedUpdatedAt?: string | null;
  },
): Promise<string> {
  const now = await claimReportVersionLock(
    reportId,
    payload.expectedUpdatedAt,
    { status: "resolved" },
  );

  const { error: assessmentError } = await supabase
    .from("report_assessments")
    .upsert(
      {
        report_id: reportId,
        endorsed_resources: {
          approved_resource: payload.approvedResource,
          fulfillment_method: payload.fulfillmentMethod,
          release_date: payload.releaseDate,
          endorsed_at: now,
        },
        reviewed_by: payload.officerId ?? null,
        updated_at: now,
      },
      { onConflict: "report_id" },
    );

  if (assessmentError) {
    throw new Error(
      `Failed to save resource allocation: ${assessmentError.message}`,
    );
  }

  return now;
}

export async function saveResourceDispatch(
  reportId: string,
  endorsedResources: string[],
  officerId?: string,
  expectedUpdatedAt?: string | null,
): Promise<string> {
  const now = await claimReportVersionLock(reportId, expectedUpdatedAt);

  const { error } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      endorsed_resources: endorsedResources,
      reviewed_by: officerId ?? null,
      updated_at: now,
    },
    { onConflict: "report_id" },
  );

  if (error) {
    throw new Error(`Failed to save resource dispatch: ${error.message}`);
  }

  return now;
}