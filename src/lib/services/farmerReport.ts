import { supabase } from "../supabase";
import { compressImage } from "../utils/imageCompression";
import { analyzeReportSeverityWithGemini } from "./ai/geminiSeverityService";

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

// max 6MB per file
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

// submits a new incident report to the backend via RPC submit_report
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
    const compressedPhotos: File[] = [];

    // upload each photo to report-media bucket: <userId>/<clientRequestId>/<filename>
    for (let i = 0; i < selectedPhotos.length; i++) {
      const originalPhoto = selectedPhotos[i];
      let photoToUpload: File;

      try {
        photoToUpload = await compressImage(originalPhoto, {
          maxWidth: 1920,
          maxHeight: 1920,
          quality: 0.8,
          outputType: "image/jpeg",
        });
      } catch {
        photoToUpload = originalPhoto;
      }

      compressedPhotos.push(photoToUpload);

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

    // call the submit_report RPC function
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

    // gmini AI preliminary severity & image classification for newly created reports
    if (!submitResult.duplicate && submitResult.id) {
      const aiResult = await analyzeReportSeverityWithGemini({
        crops: input.crops,
        problemType: input.problem_type,
        assistanceType: input.assistance_type,
        description: trimmedDescription,
        photos: compressedPhotos,
      });

      const { error: aiSaveError } = await supabase.rpc(
        "save_initial_ai_assessment",
        {
          p_report_id: submitResult.id,
          p_ai_severity: aiResult.ai_severity,
          p_ai_classification: aiResult.ai_classification,
          p_ai_confidence: aiResult.ai_confidence,
          p_ai_rationale: aiResult.ai_rationale,
        }
      );

      if (aiSaveError) {
        console.error(
          "[ALIS'TO AI] Failed to save initial AI assessment:",
          aiSaveError.message
        );
      }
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