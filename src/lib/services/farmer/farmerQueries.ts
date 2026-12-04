import { supabase } from "../../supabase";
import type {
  FarmerAssignedExpert,
  FarmerEndorsedResource,
  FarmerExpertAssessment,
  FarmerReportItem,
  OcvasBulletinItem,
} from "./types";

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

// --- OCVAS Bulletins & Bubble ni Maya ---

const DISMISSED_BULLETINS_STORAGE_KEY = "alisto_dismissed_ocvas_bulletins_v1";

export async function getActiveOcvasBulletins(
  farmerBarangay?: string | null,
): Promise<{
  data: OcvasBulletinItem[];
  error: string | null;
}> {
  try {
    const nowIso = new Date().toISOString();

    const { data, error } = await supabase
      .from("ocvas_bulletins")
      .select(
        "id, reference_code, bulletin_type, title, content, target_barangays, cluster_key, status, expires_at, issued_by_name, created_at, summary_taglish, summary_has_outbreak, summarized_at",
      )
      .eq("status", "active")
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order("created_at", { ascending: false });

    if (error) {
      return {
        data: [],
        error: "Hindi makuha ang mga abiso ng OCVAS sa ngayon.",
      };
    }

    const normalizedFarmerBarangay = farmerBarangay?.trim().toLowerCase() ?? "";

    const bulletins: OcvasBulletinItem[] = (data ?? [])
      .map((row) => {
        const targets = Array.isArray(row.target_barangays)
          ? row.target_barangays.filter(
              (b): b is string => typeof b === "string" && b.trim().length > 0,
            )
          : [];

        const isCityWide = targets.length === 0;
        const isBarangayTargeted =
          Boolean(normalizedFarmerBarangay) &&
          targets.some(
            (b) => b.trim().toLowerCase() === normalizedFarmerBarangay,
          );

        return {
          id: String(row.id),
          referenceCode: String(row.reference_code || ""),
          bulletinType: String(row.bulletin_type || "Abiso"),
          title: String(row.title || ""),
          content: String(row.content || ""),
          targetBarangays: targets,
          clusterKey:
            typeof row.cluster_key === "string" ? row.cluster_key : null,
          status: String(row.status || "active"),
          expiresAt:
            typeof row.expires_at === "string" ? row.expires_at : null,
          issuedByName: String(row.issued_by_name || "OCVAS Batangas City"),
          createdAt: String(row.created_at || new Date().toISOString()),
          isBarangayMatch: isCityWide || isBarangayTargeted,
          isCityWide,
          summaryTaglish:
            typeof row.summary_taglish === "string" ? row.summary_taglish : null,
          summaryHasOutbreak:
            typeof row.summary_has_outbreak === "boolean"
              ? row.summary_has_outbreak
              : null,
          summarizedAt:
            typeof row.summarized_at === "string" ? row.summarized_at : null,
        };
      })
      .filter((b) => b.isBarangayMatch);

    return { data: bulletins, error: null };
  } catch (err) {
    return {
      data: [],
      error:
        err instanceof Error
          ? err.message
          : "May problema sa pagkuha ng mga abiso ng OCVAS.",
    };
  }
}

export function getDismissedBulletinIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(DISMISSED_BULLETINS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

export function dismissBulletinId(bulletinId: string): string[] {
  const current = getDismissedBulletinIds();
  if (current.includes(bulletinId)) return current;
  const updated = [...current, bulletinId];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        DISMISSED_BULLETINS_STORAGE_KEY,
        JSON.stringify(updated),
      );
    } catch {
      // Ignore storage quota / private mode errors
    }
  }
  return updated;
}