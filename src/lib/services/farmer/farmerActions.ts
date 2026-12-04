import { supabase } from "../../supabase";
import { compressImage } from "../../utils/imageCompression";
import type {
  FarmerAssignedExpert,
  FarmerEndorsedResource,
  FarmerExpertAssessment,
  FarmerReportItem,
  SubmitReportInput,
  SubmitReportResult,
} from "./types";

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
  input: SubmitReportInput,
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

    const clientRequestId = input.clientRequestId ?? crypto.randomUUID();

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
      }),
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

// --- Report History & Status Mapping ---

const PROBLEM_TYPE_LABELS: Record<string, string> = {
  pest: "Peste / Sakit sa Pananim",
  weather: "Pinsala dahil sa Panahon",
  water: "Problema sa Tubig / Patubig",
  other: "Iba Pang Suliranin",
};

const ASSISTANCE_TYPE_LABELS: Record<string, string> = {
  help: "Humingi ng Tulong",
  inspection: "Magpasuri ng Problema",
  information: "Magbigay ng Impormasyon",
  unsure: "Hindi Sigurado",
};

function mapStatusToStage(
  rawStatus: string,
  hasAssignedExpert: boolean,
): 0 | 1 | 2 | 3 | 4 | 5 {
  const status = rawStatus.toLowerCase();
  if (status === "resolved") return 5;
  if (status === "verified") return 4;
  if (status === "needs_info") return 3;
  if (status === "under_review" || hasAssignedExpert) return 2;
  if (status === "rejected") return 0;
  return 1; // "pending"
}

function formatCropName(crop: string): string {
  const trimmed = crop.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

export function parseExpertNotes(
  rawNotes: string,
  revisitDate: string | null,
  assessedAt: string | null,
): {
  rejectionReason: string | null;
  expertAssessment: FarmerExpertAssessment | null;
} {
  const normalized = rawNotes
    .replace(/\r\n/g, "\n")
    .replace(/(\d{4}-\d{2}-\d{2}T)\s*\n\s*(\d{2}:\d{2})/g, "$1$2");

  const lines = normalized.split("\n");

  type SectionKey =
    | "findings"
    | "rejectionReason"
    | "assignedAt"
    | "findingsAt"
    | "revisitCompletedAt"
    | "endorsedAt"
    | "recommendedAction"
    | "revisitStatus"
    | "revisitNote";

  const buckets: Record<SectionKey, string[]> = {
    findings: [],
    rejectionReason: [],
    assignedAt: [],
    findingsAt: [],
    revisitCompletedAt: [],
    endorsedAt: [],
    recommendedAction: [],
    revisitStatus: [],
    revisitNote: [],
  };

  let currentSection: SectionKey = "findings";

  const tagPatterns: Array<{ regex: RegExp; key: SectionKey }> = [
    {
      regex: /^\[OCVAS Rejection Reason\]\s*:?\s*(.*)$/i,
      key: "rejectionReason",
    },
    { regex: /^\[Expert Assigned At\]\s*:?\s*(.*)$/i, key: "assignedAt" },
    { regex: /^\[Expert Findings At\]\s*:?\s*(.*)$/i, key: "findingsAt" },
    {
      regex: /^\[Revisit Completed At\]\s*:?\s*(.*)$/i,
      key: "revisitCompletedAt",
    },
    { regex: /^\[Expert Endorsed At\]\s*:?\s*(.*)$/i, key: "endorsedAt" },
    {
      regex: /^\[Recommended Action\]\s*:?\s*(.*)$/i,
      key: "recommendedAction",
    },
    {
      regex: /^\[10-Day Revisit Status\]\s*:?\s*(.*)$/i,
      key: "revisitStatus",
    },
    { regex: /^\[10-Day Revisit Note\]\s*:?\s*(.*)$/i, key: "revisitNote" },
  ];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    let matchedTag = false;

    for (const { regex, key } of tagPatterns) {
      const match = trimmed.match(regex);
      if (match) {
        currentSection = key;
        if (match[1]?.trim()) {
          buckets[key].push(match[1].trim());
        }
        matchedTag = true;
        break;
      }
    }

    if (!matchedTag) {
      if (/^\[[A-Za-z0-9\s-]+\]\s*:/.test(trimmed)) {
        continue;
      }
      buckets[currentSection].push(rawLine);
    }
  }

  const joinClean = (arr: string[]) => {
    const text = arr.join("\n").trim();
    return text.length > 0 ? text : null;
  };

  const joinTimestamp = (arr: string[]) => {
    const text = arr.join("").trim();
    return text.length > 0 ? text : null;
  };

  const rejectionReason = joinClean(buckets.rejectionReason);
  const assignedAt = joinTimestamp(buckets.assignedAt);
  const findingsAt = joinTimestamp(buckets.findingsAt);
  const revisitCompletedAt = joinTimestamp(buckets.revisitCompletedAt);
  const endorsedAt = joinTimestamp(buckets.endorsedAt);

  let findings = joinClean(buckets.findings);
  let recommendedAction = joinClean(buckets.recommendedAction);
  const revisitStatus = joinClean(buckets.revisitStatus);
  const revisitNote = joinClean(buckets.revisitNote);

  if (findings && !recommendedAction) {
    const legacyMatch = findings.match(
      /^(?:Field Findings:\s*)?([\s\S]*?)\s*Recommended Action:\s*([\s\S]+)$/i,
    );
    if (legacyMatch) {
      findings = legacyMatch[1]?.trim() || null;
      recommendedAction = legacyMatch[2]?.trim() || null;
    } else if (/^Field Findings:\s*/i.test(findings)) {
      findings = findings.replace(/^Field Findings:\s*/i, "").trim() || null;
    }
  }

  const hasAnyContent = Boolean(
    assignedAt ||
      findings ||
      findingsAt ||
      recommendedAction ||
      revisitDate ||
      revisitStatus ||
      revisitNote ||
      revisitCompletedAt ||
      endorsedAt,
  );

  return {
    rejectionReason,
    expertAssessment: hasAnyContent
      ? {
          assignedAt,
          findings,
          findingsAt,
          recommendedAction,
          revisitDate,
          revisitStatus,
          revisitNote,
          revisitCompletedAt,
          endorsedAt,
          assessedAt,
        }
      : null,
  };
}

export async function getFarmerReports(): Promise<{
  data: FarmerReportItem[];
  error: string | null;
}> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        data: [],
        error: "Hindi makuha ang iyong account. Mangyaring mag-log in muli.",
      };
    }

    const { data, error } = await supabase
      .from("incident_reports")
      .select(
        `
        id,
        reference_no,
        crops,
        problem_type,
        assistance_type,
        description,
        barangay,
        status,
        created_at,
        updated_at,
        media:report_media ( storage_path ),
        assessment:report_assessments (
          assigned_expert_id,
          expert_notes,
          revisit_date,
          endorsed_resources,
          approved_resource,
          fulfillment_method,
          release_date,
          resource_endorsed,
          updated_at
        )
      `,
      )
      .eq("farmer_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return {
        data: [],
        error: "Hindi makuha ang iyong mga ulat. Pakisubukang muli.",
      };
    }

    const rows = (data ?? []) as Record<string, unknown>[];

    const expertIds = Array.from(
      new Set(
        rows
          .map((row) => {
            const assessment = Array.isArray(row.assessment)
              ? (row.assessment[0] as Record<string, unknown> | undefined)
              : (row.assessment as Record<string, unknown> | null | undefined);
            return typeof assessment?.assigned_expert_id === "string"
              ? assessment.assigned_expert_id
              : null;
          })
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const expertsById = new Map<string, FarmerAssignedExpert>();
    if (expertIds.length > 0) {
      const { data: expertRows } = await supabase
        .from("profiles")
        .select("id, full_name, specialization")
        .in("id", expertIds);

      for (const exp of expertRows ?? []) {
        expertsById.set(String(exp.id), {
          id: String(exp.id),
          name: (exp.full_name as string) || "Dalubhasa ng OCVAS",
          specialization:
            typeof exp.specialization === "string" && exp.specialization.trim()
              ? exp.specialization.trim()
              : "Dalubhasa sa Pananim",
          affiliation: "Tanggapan ng Pagsasaka (OCVAS)",
        });
      }
    }

    const reports = await Promise.all(
      rows.map(async (row) => {
        const assessmentObj = Array.isArray(row.assessment)
          ? (row.assessment[0] as Record<string, unknown> | undefined)
          : (row.assessment as Record<string, unknown> | null | undefined);

        const rawStatus = String(row.status || "pending");
        const assignedExpertId =
          typeof assessmentObj?.assigned_expert_id === "string"
            ? assessmentObj.assigned_expert_id
            : null;

        const expert = assignedExpertId
          ? (expertsById.get(assignedExpertId) ?? {
              id: assignedExpertId,
              name: "Nakatalagang Eksperto",
              specialization: "Dalubhasa sa Pananim",
              affiliation: "Tanggapan ng Pagsasaka (OCVAS)",
            })
          : null;

        const notes =
          typeof assessmentObj?.expert_notes === "string"
            ? assessmentObj.expert_notes
            : "";
        const revisitDate =
          typeof assessmentObj?.revisit_date === "string" &&
          assessmentObj.revisit_date.trim()
            ? assessmentObj.revisit_date.trim()
            : null;
        const assessedAt =
          typeof assessmentObj?.updated_at === "string" &&
          assessmentObj.updated_at.trim()
            ? assessmentObj.updated_at.trim()
            : null;

        const { rejectionReason, expertAssessment } = parseExpertNotes(
          notes,
          revisitDate,
          assessedAt,
        );

        const rawEndorsed = assessmentObj?.endorsed_resources;
        const jsonbEndorsed =
          rawEndorsed &&
          !Array.isArray(rawEndorsed) &&
          typeof rawEndorsed === "object"
            ? (rawEndorsed as Record<string, unknown>)
            : null;

        const approvedResourceName =
          typeof jsonbEndorsed?.approved_resource === "string" &&
          jsonbEndorsed.approved_resource.trim()
            ? jsonbEndorsed.approved_resource.trim()
            : typeof assessmentObj?.approved_resource === "string" &&
                assessmentObj.approved_resource.trim()
              ? assessmentObj.approved_resource.trim()
              : null;

        const endorsedResource: FarmerEndorsedResource | null =
          approvedResourceName
            ? {
                approvedResource: approvedResourceName,
                fulfillmentMethod:
                  typeof jsonbEndorsed?.fulfillment_method === "string"
                    ? jsonbEndorsed.fulfillment_method
                    : typeof assessmentObj?.fulfillment_method === "string"
                      ? assessmentObj.fulfillment_method
                      : "",
                releaseDate:
                  typeof jsonbEndorsed?.release_date === "string"
                    ? jsonbEndorsed.release_date
                    : typeof assessmentObj?.release_date === "string"
                      ? assessmentObj.release_date
                      : "",
                endorsedAt:
                  typeof jsonbEndorsed?.endorsed_at === "string"
                    ? jsonbEndorsed.endorsed_at
                    : expertAssessment?.endorsedAt ?? null,
              }
            : null;

        const mediaItems = Array.isArray(row.media)
          ? (row.media as Array<{ storage_path?: string }>)
          : [];

        const photoUrls = (
          await Promise.all(
            mediaItems.slice(0, 3).map(async (item) => {
              if (!item.storage_path) return null;
              const { data: signed } = await supabase.storage
                .from("report-media")
                .createSignedUrl(item.storage_path, 3600);
              return signed?.signedUrl ?? null;
            }),
          )
        ).filter((url): url is string => Boolean(url));

        const rawProblemType = String(row.problem_type || "other");
        const rawAssistanceType = String(row.assistance_type || "unsure");
        const crops = Array.isArray(row.crops)
          ? row.crops
              .filter(
                (c): c is string => typeof c === "string" && c.trim().length > 0,
              )
              .map(formatCropName)
          : [];

        const latestUpdatedAt =
          assessedAt ??
          (typeof row.updated_at === "string" ? row.updated_at : null);

        return {
          id: String(row.id),
          referenceNo: String(row.reference_no || ""),
          title: PROBLEM_TYPE_LABELS[rawProblemType] || rawProblemType,
          crops,
          date: String(row.created_at || new Date().toISOString()),
          updatedAt: latestUpdatedAt,
          rawStatus,
          stage: mapStatusToStage(rawStatus, Boolean(assignedExpertId)),
          description: String(row.description || ""),
          assistance:
            ASSISTANCE_TYPE_LABELS[rawAssistanceType] || rawAssistanceType,
          location: String(row.barangay || "Batangas City"),
          photoUrls,
          expert,
          expertAssessment,
          rejectionReason,
          endorsedResource,
        } satisfies FarmerReportItem;
      }),
    );

    return { data: reports, error: null };
  } catch (err) {
    return {
      data: [],
      error:
        err instanceof Error
          ? err.message
          : "May problema sa pagkuha ng iyong mga ulat.",
    };
  }
}