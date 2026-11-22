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
      p_symptoms: [],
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
