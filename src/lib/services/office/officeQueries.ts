import { supabase } from "../../supabase";
import {
  ASSISTANCE_TYPE_LABELS,
  PROBLEM_TYPE_LABELS,
  formatCropList,
} from "./officeHelpers";
import type { ActiveFieldExpert, OfficeReportItem } from "./types";

export async function getAllOfficeReports(): Promise<OfficeReportItem[]> {
  const { data, error } = await supabase
    .from("incident_reports")
    .select(
      `
      *,
      farmer:profiles!incident_reports_farmer_id_fkey (
        full_name,
        mobile_number,
        barangay,
        farm_size_ha,
        latitude,
        longitude
      ),
      media:report_media ( storage_path, kind ),
      assessment:report_assessments (
        assigned_expert_id,
        ai_severity,
        confirmed_severity,
        severity_confirmed,
        ai_classification,
        ai_confidence,
        ai_rationale,
        endorsed_resources,
        expert_notes,
        revisit_date,
        updated_at
      )
    `,
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch farmer reports: ${error.message}`);
  }

  const rows = (data ?? []) as Record<string, unknown>[];

  return Promise.all(
    rows.map(async (row, index) => {
      const farmerObj = row.farmer as
        | {
            full_name?: string;
            mobile_number?: string | null;
            barangay?: string;
            farm_size_ha?: number | null;
            latitude?: number | null;
            longitude?: number | null;
          }
        | null
        | undefined;

      const assessmentObj = Array.isArray(row.assessment)
        ? (row.assessment[0] as Record<string, unknown> | undefined)
        : (row.assessment as Record<string, unknown> | null | undefined);

      const createdAt = (row.created_at as string) || new Date().toISOString();
      const updatedAt = (row.updated_at as string) || createdAt;
      const year = new Date(createdAt).getFullYear();

      const rawProblemType = (row.problem_type as string) || "other";
      const rawAssistanceType = (row.assistance_type as string) || "inspection";

      let resolvedPhotoUrl: string | null = null;
      let resolvedPhotoFilename: string | null = null;
      const mediaItems = Array.isArray(row.media)
        ? (row.media as Array<{ storage_path?: string }>)
        : [];
      const firstMediaPath = mediaItems[0]?.storage_path;

      if (firstMediaPath) {
        resolvedPhotoFilename = firstMediaPath.split("/").pop() ?? null;
        const { data: signed } = await supabase.storage
          .from("report-media")
          .createSignedUrl(firstMediaPath, 3600);
        resolvedPhotoUrl = signed?.signedUrl ?? null;
      }

      const lat =
        typeof row.latitude === "number"
          ? row.latitude
          : typeof farmerObj?.latitude === "number"
            ? farmerObj.latitude
            : null;

      const lng =
        typeof row.longitude === "number"
          ? row.longitude
          : typeof farmerObj?.longitude === "number"
            ? farmerObj.longitude
            : null;

      return {
        id: String(row.id),
        reference_code:
          (row.reference_no as string) ||
          `ALISTO-${year}-${String(1000 + index)}`,
        crop_type: formatCropList(row.crops),
        category: PROBLEM_TYPE_LABELS[rawProblemType] || rawProblemType,
        requested_action:
          ASSISTANCE_TYPE_LABELS[rawAssistanceType] || rawAssistanceType,
        description:
          (row.description as string) || "No field description provided.",
        barangay:
          (row.barangay as string) || farmerObj?.barangay || "Batangas City",
        latitude: lat,
        longitude: lng,
        status: (row.status as string) || "pending",
        ai_severity:
          (assessmentObj?.confirmed_severity as string) ||
          (assessmentObj?.ai_severity as string) ||
          "Moderate",
        severity_confirmed: Boolean(assessmentObj?.severity_confirmed),
        photo_url: resolvedPhotoUrl,
        photo_filename: resolvedPhotoFilename,
        created_at: createdAt,
        updated_at: updatedAt,
        farmer_name: farmerObj?.full_name || "Registered Farmer",
        farmer_phone: farmerObj?.mobile_number || null,
        farm_size_ha:
          typeof farmerObj?.farm_size_ha === "number"
            ? farmerObj.farm_size_ha
            : null,
        assigned_expert_id:
          (assessmentObj?.assigned_expert_id as string) || null,
        expert_notes: (assessmentObj?.expert_notes as string) || null,
        revisit_date: (assessmentObj?.revisit_date as string) || null,
        assessment_updated_at:
          (assessmentObj?.updated_at as string) || null,
        endorsed_resources:
          assessmentObj?.endorsed_resources &&
          typeof assessmentObj.endorsed_resources === "object"
            ? (assessmentObj.endorsed_resources as OfficeReportItem["endorsed_resources"])
            : null,
        ai_classification:
          (assessmentObj?.ai_classification as string) || null,
        ai_confidence:
          typeof assessmentObj?.ai_confidence === "number"
            ? assessmentObj.ai_confidence
            : null,
        ai_rationale: (assessmentObj?.ai_rationale as string) || null,
      };
    }),
  );
}

export async function getActiveFieldExperts(): Promise<ActiveFieldExpert[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, specialization, barangay, is_active")
    .eq("role", "expert")
    .order("full_name", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch field experts: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: String(row.id),
    full_name: (row.full_name as string) || "Field Specialist",
    specialization: (row.specialization as string) || null,
    barangay: (row.barangay as string) || null,
    is_active: row.is_active !== false,
  }));
}