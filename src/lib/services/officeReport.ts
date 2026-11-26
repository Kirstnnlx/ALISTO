import { supabase } from "../supabase";

export interface OfficeReportItem {
  id: string;
  reference_code: string;
  crop_type: string;
  category: string;
  requested_action: string;
  description: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  status: string;
  ai_severity: string;
  severity_confirmed: boolean;
  photo_url: string | null;
  created_at: string;
  farmer_name: string;
  assigned_expert_id: string | null;
  expert_notes?: string | null;
  revisit_date?: string | null;
}

export interface OutbreakMapCluster {
  id: string;
  barangay: string;
  crop: string;
  issue: string;
  severity: "Critical" | "High" | "Moderate";
  reportCount: number;
  coords: string;
  latitude: number;
  longitude: number;
  status: string;
}

export interface OfficeDashboardStats {
  totalReports: number;
  pendingReview: number;
  verifiedApproved: number;
  weeklyNew: number;
}

const PROBLEM_TYPE_LABELS: Record<string, string> = {
  pest: "Peste / Sakit sa Pananim",
  weather: "Pinsala dahil sa Panahon",
  water: "Problema sa Tubig / Patubig",
  other: "Iba pang Problema",
};

const ASSISTANCE_TYPE_LABELS: Record<string, string> = {
  help: "Humingi ng Tulong",
  inspection: "Magpasuri ng Problema",
  information: "Humingi ng Impormasyon",
  unsure: "Hindi Tiyak",
};

function formatCropList(crops: unknown): string {
  if (!Array.isArray(crops) || crops.length === 0) {
    return "Unspecified Crop";
  }

  return crops
    .map((crop) =>
      String(crop)
        .trim()
        .replace(/\b\w/g, (char) => char.toUpperCase())
    )
    .join(", ");
}

export async function getAllOfficeReports(): Promise<OfficeReportItem[]> {
  const { data, error } = await supabase
    .from("incident_reports")
    .select(
      `
      *,
      farmer:profiles!incident_reports_farmer_id_fkey ( full_name, barangay, latitude, longitude ),
      media:report_media ( storage_path, kind ),
      assessment:report_assessments (
        assigned_expert_id,
        ai_severity,
        confirmed_severity,
        severity_confirmed,
        expert_notes,
        revisit_date
      )
    `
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
            barangay?: string;
            latitude?: number | null;
            longitude?: number | null;
          }
        | null
        | undefined;

      const assessmentObj = Array.isArray(row.assessment)
        ? (row.assessment[0] as Record<string, unknown> | undefined)
        : (row.assessment as Record<string, unknown> | null | undefined);

      const createdAt = (row.created_at as string) || new Date().toISOString();
      const year = new Date(createdAt).getFullYear();

      const rawProblemType = (row.problem_type as string) || "other";
      const rawAssistanceType = (row.assistance_type as string) || "inspection";

      // Resolve first photo URL from report_media.storage_path
      let resolvedPhotoUrl: string | null = null;
      const mediaItems = Array.isArray(row.media)
        ? (row.media as Array<{ storage_path?: string }>)
        : [];
      const firstMediaPath = mediaItems[0]?.storage_path;

      if (firstMediaPath) {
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
        crop_type: Array.isArray(row.crops)
          ? (row.crops as string[]).join(", ")
          : "Unspecified Crop",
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
        created_at: createdAt,
        farmer_name: farmerObj?.full_name || "Registered Farmer",
        assigned_expert_id:
          (assessmentObj?.assigned_expert_id as string) || null,
        expert_notes: (assessmentObj?.expert_notes as string) || null,
        revisit_date: (assessmentObj?.revisit_date as string) || null,
      };
    })
  );
}

export function computeOfficeStats(
  reports: OfficeReportItem[]
): OfficeDashboardStats {
  const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const pendingReview = reports.filter((r) =>
    ["pending", "pending_review", "submitted"].includes(r.status.toLowerCase())
  ).length;

  const verifiedApproved = reports.filter((r) =>
    ["verified", "resolved", "approved", "dispatched"].includes(
      r.status.toLowerCase()
    )
  ).length;

  const weeklyNew = reports.filter(
    (r) => new Date(r.created_at).getTime() >= oneWeekAgo
  ).length;

  return {
    totalReports: reports.length,
    pendingReview,
    verifiedApproved,
    weeklyNew,
  };
}

export function buildOutbreakClusters(
  reports: OfficeReportItem[]
): OutbreakMapCluster[] {
  const grouped = new Map<string, OfficeReportItem[]>();

  for (const rep of reports) {
    const key = rep.barangay || "Batangas City";
    const existing = grouped.get(key) ?? [];
    existing.push(rep);
    grouped.set(key, existing);
  }

  return Array.from(grouped.entries())
    .slice(0, 5)
    .map(([barangay, items], i) => {
      const latest = items[0];
      const lat = latest.latitude ?? 13.7565 + i * 0.012;
      const lng = latest.longitude ?? 121.0583 + i * 0.014;

      const hasCritical = items.some(
        (x) => x.ai_severity.toLowerCase() === "critical"
      );
      const hasHigh = items.some(
        (x) => x.ai_severity.toLowerCase() === "high"
      );

      return {
        id: `CL-${i + 1}`,
        barangay,
        crop: formatCropList(latest.crop_type),
        issue: latest.category,
        severity: hasCritical ? "Critical" : hasHigh ? "High" : "Moderate",
        reportCount: items.length,
        coords: `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`,
        latitude: lat,
        longitude: lng,
        status: latest.status,
      };
    });
}

export async function assignExpertToReport(
  reportId: string,
  expertId: string | null,
  officerId?: string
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
      { onConflict: "report_id" }
    );

  if (assessmentError) {
    throw new Error(`Failed to assign expert: ${assessmentError.message}`);
  }

  if (expertId) {
    const { error: statusError } = await supabase
      .from("incident_reports")
      .update({
        status: "under_review",
        updated_at: new Date().toISOString(),
      })
      .eq("id", reportId);

    if (statusError) {
      throw new Error(`Failed to update report status: ${statusError.message}`);
    }
  }
}

export async function confirmReportSeverity(
  reportId: string,
  confirmedSeverity: "Critical" | "High" | "Moderate",
  officerId?: string
): Promise<void> {
  const { error } = await supabase.from("report_assessments").upsert(
    {
      report_id: reportId,
      confirmed_severity: confirmedSeverity,
      severity_confirmed: true,
      reviewed_by: officerId ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "report_id" }
  );

  if (error) {
    throw new Error(`Failed to confirm severity: ${error.message}`);
  }
}

export async function updateReportStatus(
  reportId: string,
  status: string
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