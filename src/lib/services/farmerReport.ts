import { supabase } from "../supabase";
import { compressImage } from "../utils/imageCompression";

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
  if (
    rawMessage.includes("invalid_media_path") ||
    rawMessage.includes("file_missing")
  ) {
    return "Hindi matagpuan ang na-upload na larawan. Pakisubukan muling i-upload.";
  }

  return "Hindi naipasa ang ulat. Pakisubukan muli makalipas ang ilang sandali.";
}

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

    const clientRequestId = crypto.randomUUID();

    // compress and upload all photos in parallel
    const uploadResults = await Promise.all(
      selectedPhotos.map(async (originalPhoto) => {
        let photoToUpload: File;
        try {
          photoToUpload = await compressImage(originalPhoto, {
            maxWidth: 1280,
            maxHeight: 1280,
            quality: 0.8,
            outputType: "image/jpeg",
          });
        } catch {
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
          return { ok: false as const, fileName: originalPhoto.name };
        }

        return {
          ok: true as const,
          media: {
            path: storagePath,
            mime_type: photoToUpload.type,
            size_bytes: photoToUpload.size,
          } satisfies ReportMediaPayloadItem,
        };
      })
    );

    const failedUpload = uploadResults.find((r) => !r.ok);
    if (failedUpload && !failedUpload.ok) {
      const succeededPaths = uploadResults
        .filter((r): r is Extract<typeof r, { ok: true }> => r.ok)
        .map((r) => r.media.path);

      if (succeededPaths.length > 0) {
        await supabase.storage.from("report-media").remove(succeededPaths);
      }

      return {
        data: null,
        error: `Hindi nai-upload ang larawan (${failedUpload.fileName}). Pakisubukan muli.`,
      };
    }

    const uploadedMedia = uploadResults
      .filter((r): r is Extract<typeof r, { ok: true }> => r.ok)
      .map((r) => r.media);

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

    const submitResult = data as SubmitReportResult;

    // trigger server-side Edge Function for secure Gemini AI triage
    if (!submitResult.duplicate && submitResult.id) {
      void supabase.functions
        .invoke("analyze-report", {
          body: { report_id: submitResult.id },
        })
        .then(({ error }) => {
          if (error) {
            console.error("[ALIS'TO AI] Edge function error:", error.message);
          }
        });
    }

    return {
      data: submitResult,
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