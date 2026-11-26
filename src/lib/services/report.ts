import { supabase } from "../supabase";
import { compressImage } from "../utils/imageCompression";

// ------- farmer's interface ------- 
export type ReportCategory = "pest" | "weather" | "water" | "other";

export type AssistanceType =
  | "help"
  | "inspection"
  | "information"
  | "unsure";

export type SubmitReportInput = {
  crops: string[];
  problem_type: ReportCategory;
  assistance_type: AssistanceType;
  description: string;
  barangay: string;
  photos?: File[];
};

export type SubmitReportResult = {
  id: string;
  reference_no: string;
  duplicate: boolean;
};

type ReportMediaPayloadItem = {
  path: string;
  mime_type: string;
  size_bytes: number;
};

// max 6mb per file
const MAX_FILE_SIZE_BYTES = 6 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function getFileExtension(file: File): string {
  const match = file.name.match(/\.([a-zA-Z0-9]+)$/);
  if (match) return match[1].toLowerCase();
  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

function mapSubmitReportError(rawMessage?: string): string {
  if (!rawMessage) {
    return "May problema sa pagpasa ng ulat. Subukan muli.";
  }

  if (rawMessage.includes("not_authenticated")) {
    return "Hindi ka naka-log in. Mangyaring mag-log in muli.";
  }
  if (rawMessage.includes("farmers_only")) {
    return "Ang mga rehistradong magsasaka lamang ang maaaring magpasa ng ulat.";
  }
  if (rawMessage.includes("crops_required")) {
    return "Pumili ng kahit isang pananim bago magsumite.";
  }
  if (rawMessage.includes("description_too_short")) {
    return "Kailangan ng hindi bababa sa 10 karakter sa paglalarawan ng problema.";
  }
  if (rawMessage.includes("coordinates_required")) {
    return "Kailangan may nakarehistrong GPS coordinates ang iyong sakahan sa iyong profile.";
  }
  if (rawMessage.includes("daily_limit")) {
    return "Naabot mo na ang limitasyon na 10 ulat sa loob ng 24 oras. Subukan muli bukas.";
  }
  if (rawMessage.includes("too_many_photos")) {
    return "Maaari lamang maglakip ng hanggang tatlong (3) larawan bawat ulat.";
  }
  if (rawMessage.includes("invalid_media_path") || rawMessage.includes("file_missing")) {
    return "Hindi matagpuan ang na-upload na larawan. Pakisubukan muling i-upload.";
  }

  return "Hindi naipasa ang ulat. Pakisubukan muli makalipas ang ilang sandali.";
}

// submits a new incident report to the backend via rpc submit_report
export async function submitIncidentReport(
  input: SubmitReportInput
): Promise<{ data: SubmitReportResult | null; error: string | null }> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        data: null,
        error: "Hindi makuha ang iyong account. Mangyaring mag-log in muli.",
      };
    }

    if (!input.crops || input.crops.length === 0) {
      return {
        data: null,
        error: "Pumili ng kahit isang apektadong pananim.",
      };
    }

    if (!input.problem_type) {
      return {
        data: null,
        error: "Pumili ng uri ng problema.",
      };
    }

    if (!input.assistance_type) {
      return {
        data: null,
        error: "Pumili ng uri ng tulong o aksyon na kailangan.",
      };
    }

    const trimmedDescription = input.description?.trim() ?? "";
    if (trimmedDescription.length < 10) {
      return {
        data: null,
        error: "Maglagay ng hindi bababa sa 10 karakter para sa detalye ng ulat.",
      };
    }

    if (!input.barangay || input.barangay.trim().length === 0) {
      return {
        data: null,
        error: "Walang nakarehistrong lokasyon ng sakahan sa iyong profile.",
      };
    }

    const selectedPhotos = (input.photos ?? []).slice(0, 3);
    for (const photo of selectedPhotos) {
      if (!ALLOWED_MIME_TYPES.has(photo.type)) {
        return {
          data: null,
          error: `Hindi suportado ang format ng larawan (${photo.name}). Gamitin lamang ang JPG, PNG, o WebP.`,
        };
      }

      if (photo.size > MAX_FILE_SIZE_BYTES) {
        return {
          data: null,
          error: `Masyadong malaki ang larawan (${photo.name}). Ang limitasyon ay 6MB bawat file.`,
        };
      }
    }

    // generate a client request id for idempotency and folder naming
    const clientRequestId = crypto.randomUUID();
    const uploadedMedia: ReportMediaPayloadItem[] = [];

    // upload each photo to report-media bucket: <userId>/<clientRequestId>/<filename>
    for (let i = 0; i < selectedPhotos.length; i++) {
      const originalPhoto = selectedPhotos[i];
      let photoToUpload: File;

      try {
        // compress image using canvas before uploading to save bandwidth and fit storage limits
        photoToUpload = await compressImage(originalPhoto, {
          maxWidth: 1920,
          maxHeight: 1920,
          quality: 0.8,
          outputType: "image/jpeg",
        });
      } catch {
        // fallback to original photo if compression fails
        photoToUpload = originalPhoto;
      }

      const extension = getFileExtension(photoToUpload);
      const fileName = `${crypto.randomUUID()}.${extension}`;
      const storagePath = `${user.id}/${clientRequestId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("report-media")
        .upload(storagePath, photoToUpload, {
          contentType: photoToUpload.type,
          upsert: false,
        });

      if (uploadError) {
        // attempt to clean up any files already uploaded for this attempt
        if (uploadedMedia.length > 0) {
          await supabase.storage
            .from("report-media")
            .remove(uploadedMedia.map((m) => m.path));
        }

        return {
          data: null,
          error: `Hindi nai-upload ang larawan (${originalPhoto.name}). Pakisubukan muli.`,
        };
      }

      uploadedMedia.push({
        path: storagePath,
        mime_type: photoToUpload.type,
        size_bytes: photoToUpload.size,
      });
    }

    // call the submit_report rpc function
    const { data, error: rpcError } = await supabase.rpc("submit_report", {
      p_client_request_id: clientRequestId,
      p_crops: input.crops,
      p_problem_type: input.problem_type,
      p_assistance_type: input.assistance_type,
      p_description: trimmedDescription,
      p_latitude: null,
      p_longitude: null,
      p_location_source: "farm_profile",
      p_barangay: input.barangay.trim(),
      p_media: uploadedMedia,
    });

    if (rpcError) {
      // clean up uploaded files if submission failed
      if (uploadedMedia.length > 0) {
        await supabase.storage
          .from("report-media")
          .remove(uploadedMedia.map((m) => m.path));
      }

      return {
        data: null,
        error: mapSubmitReportError(rpcError.message),
      };
    }

    return {
      data: data as SubmitReportResult,
      error: null,
    };
  } catch (err) {
    return {
      data: null,
      error:
        err instanceof Error
          ? err.message
          : "May hindi inaasahang problema habang ipinapasa ang ulat.",
    };
  }
}


// ------- OCVAS Office Portal Queries & Helpers ------- 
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

export async function getAllOfficeReports(): Promise<OfficeReportItem[]> {
  const { data, error } = await supabase
    .from("reports")
    .select(
      `
      *,
      farmer:profiles!reports_farmer_id_fkey ( full_name, barangay, latitude, longitude )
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

      const createdAt = (row.created_at as string) || new Date().toISOString();
      const year = new Date(createdAt).getFullYear();

      const rawProblemType = (row.problem_type as string) || "other";
      const rawAssistanceType = (row.assistance_type as string) || "inspection";

      // Resolve first photo URL from report-media bucket if media array exists
      let resolvedPhotoUrl: string | null = null;
      const mediaItems = Array.isArray(row.media)
        ? (row.media as Array<{ path?: string }>)
        : [];
      const firstMediaPath = mediaItems[0]?.path;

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
          (row.reference_code as string) ||
          `ALISTO-${year}-${String(1000 + index)}`,
        crop_type: Array.isArray(row.crops)
          ? (row.crops as string[]).join(", ")
          : (row.crop_type as string) || "Unspecified Crop",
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
        ai_severity: (row.ai_severity as string) || "Moderate",
        severity_confirmed: Boolean(row.severity_confirmed),
        photo_url: resolvedPhotoUrl,
        created_at: createdAt,
        farmer_name: farmerObj?.full_name || "Registered Farmer",
        assigned_expert_id:
          (row.assigned_expert_id as string) ||
          (row.expert_id as string) ||
          null,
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
        crop: latest.crop_type,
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