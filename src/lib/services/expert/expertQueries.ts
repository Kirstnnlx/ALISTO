import { supabase } from "../../supabase";
import {
  ASSISTANCE_TYPE_LABELS,
  PROBLEM_TYPE_LABELS,
  formatCropList,
} from "../office/officeHelpers";
import type { ExpertAssignedCase } from "./types";

export async function getAssignedExpertCases(
  expertId: string
): Promise<ExpertAssignedCase[]> {
  const { data, error } = await supabase
    .from("report_assessments")
    .select(
      `
      report_id,
      assigned_expert_id,
      ai_severity,
      confirmed_severity,
      severity_confirmed,
      ai_classification,
      ai_confidence,
      ai_rationale,
      expert_notes,
      revisit_date,
      endorsed_resources,
      updated_at,
      report:incident_reports!report_assessments_report_id_fkey (
        id,
        reference_no,
        problem_type,
        assistance_type,
        description,
        barangay,
        latitude,
        longitude,
        status,
        crops,
        created_at,
        updated_at,
        farmer:profiles!incident_reports_farmer_id_fkey (
          full_name,
          mobile_number,
          barangay,
          farm_size_ha,
          latitude,
          longitude
        ),
        media:report_media (
          storage_path,
          kind
        )
      )
    `
    )
    .eq("assigned_expert_id", expertId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch assigned verifications: ${error.message}`);
  }

  const rows = (data ?? []) as Record<string, unknown>[];

  return Promise.all(
    rows
      .filter((row) => Boolean(row.report))
      .map(async (row, index) => {
        const rep = Array.isArray(row.report)
          ? (row.report[0] as Record<string, unknown>)
          : (row.report as Record<string, unknown>);

        const farmerObj = Array.isArray(rep.farmer)
          ? (rep.farmer[0] as Record<string, unknown> | undefined)
          : (rep.farmer as Record<string, unknown> | null | undefined);

        const createdAt =
          (rep.created_at as string) || new Date().toISOString();
        const updatedAt = (rep.updated_at as string) || createdAt;
        const year = new Date(createdAt).getFullYear();

        const rawProblemType = (rep.problem_type as string) || "other";
        const rawAssistanceType =
          (rep.assistance_type as string) || "inspection";

        let resolvedPhotoUrl: string | null = null;
        let resolvedPhotoFilename: string | null = null;
        const mediaItems = Array.isArray(rep.media)
          ? (rep.media as Array<{ storage_path?: string }>)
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
          typeof rep.latitude === "number"
            ? rep.latitude
            : typeof farmerObj?.latitude === "number"
              ? farmerObj.latitude
              : null;

        const lng =
          typeof rep.longitude === "number"
            ? rep.longitude
            : typeof farmerObj?.longitude === "number"
              ? farmerObj.longitude
              : null;

        return {
          id: String(rep.id),
          reference_code:
            (rep.reference_no as string) ||
            `ALS-${year}-${String(1000 + index)}`,
          crop_type: formatCropList(rep.crops),
          category: PROBLEM_TYPE_LABELS[rawProblemType] || rawProblemType,
          requested_action:
            ASSISTANCE_TYPE_LABELS[rawAssistanceType] || rawAssistanceType,
          description:
            (rep.description as string) || "No field description provided.",
          barangay:
            (rep.barangay as string) ||
            (farmerObj?.barangay as string) ||
            "Batangas City",
          latitude: lat,
          longitude: lng,
          status: (rep.status as string) || "under_review",
          ai_severity:
            (row.confirmed_severity as string) ||
            (row.ai_severity as string) ||
            "Moderate",
          severity_confirmed: Boolean(row.severity_confirmed),
          ai_classification: (row.ai_classification as string) || null,
          ai_confidence:
            typeof row.ai_confidence === "number" ? row.ai_confidence : null,
          ai_rationale: (row.ai_rationale as string) || null,
          photo_url: resolvedPhotoUrl,
          photo_filename: resolvedPhotoFilename,
          created_at: createdAt,
          updated_at: updatedAt,
          assessment_updated_at: (row.updated_at as string) || null,
          farmer_name: (farmerObj?.full_name as string) || "Registered Farmer",
          farmer_phone: (farmerObj?.mobile_number as string) || null,
          farm_size_ha:
            typeof farmerObj?.farm_size_ha === "number"
              ? farmerObj.farm_size_ha
              : null,
          assigned_expert_id: String(row.assigned_expert_id),
          expert_notes: (row.expert_notes as string) || "",
          revisit_date: (row.revisit_date as string) || null,
          endorsed_resources:
            row.endorsed_resources && typeof row.endorsed_resources === "object"
              ? (row.endorsed_resources as ExpertAssignedCase["endorsed_resources"])
              : null,
        };
      })
  );
}