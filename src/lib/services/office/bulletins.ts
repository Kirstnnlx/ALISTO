import { supabase } from "../../supabase";
import type {
  GeminiClusterInsight,
  SpatialOutbreakCluster,
} from "./outbreakClustering";

export type BulletinType = "early_warning" | "reference_article";
export type BulletinDbStatus = "active" | "archived";
export type BulletinLifecycleState =
  | "active"
  | "expiring_soon"
  | "expired"
  | "archived";

export interface OcvasBulletin {
  id: string;
  reference_code: string;
  bulletin_type: BulletinType;
  title: string;
  target_barangays: string[];
  content: string;
  cluster_key: string | null;
  status: BulletinDbStatus;
  expires_at: string | null;
  issued_by: string | null;
  issued_by_name: string;
  created_at: string;
  updated_at: string;
  lifecycle: BulletinLifecycleState;
  recipient_count: number;
  summary_taglish?: string | null;
  summary_has_outbreak?: boolean | null;
  summarized_at?: string | null;
}

export interface BulletinDraftPayload {
  clusterKey?: string | null;
  bulletinType: BulletinType;
  title: string;
  targetBarangays: string[];
  content: string;
  suggestedExpiryDays: number | null;
}

export interface ZoneConflictResult {
  hasConflict: boolean;
  isHardBlock: boolean;
  conflictingBulletin?: OcvasBulletin;
  coexistingWarnings: OcvasBulletin[];
  overlappingBarangays: string[];
  reason?: "cluster" | "barangay";
}

export interface PublishBulletinInput {
  bulletinType: BulletinType;
  title: string;
  targetBarangays: string[];
  content: string;
  clusterKey?: string | null;
  expiresAt: string | null;
  issuedById: string;
  issuedByName: string;
}

export interface UpdateBulletinInput {
  id: string;
  expectedUpdatedAt: string;
  bulletinType: BulletinType;
  title: string;
  targetBarangays: string[];
  content: string;
  expiresAt: string | null;
  status?: BulletinDbStatus;
}

export function computeBulletinLifecycle(
  status: BulletinDbStatus,
  expiresAt: string | null
): BulletinLifecycleState {
  if (status === "archived") return "archived";
  if (!expiresAt) return "active";

  const expiryMs = Date.parse(expiresAt);
  if (Number.isNaN(expiryMs)) return "active";

  const nowMs = Date.now();
  if (expiryMs <= nowMs) return "expired";

  const twoDaysMs = 48 * 60 * 60 * 1000;
  if (expiryMs - nowMs <= twoDaysMs) return "expiring_soon";

  return "active";
}

async function resolveRecipientCount(barangays: string[]): Promise<number> {
  const { data, error } = await supabase.rpc("count_targeted_farmers", {
    p_barangays: barangays,
  });

  if (error || typeof data !== "number") {
    return 0;
  }
  return data;
}

// fetch all bulletins for OCVAS staff with computed lifecycle and farmer reach counts
export async function fetchOcvasBulletins(): Promise<OcvasBulletin[]> {
  const { data, error } = await supabase
    .from("ocvas_bulletins")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load OCVAS bulletins: ${error.message}`);
  }

  const rows = data ?? [];
  const enriched = await Promise.all(
    rows.map(async (row) => {
      const targetBarangays = Array.isArray(row.target_barangays)
        ? (row.target_barangays as string[])
        : [];
      const recipientCount = await resolveRecipientCount(targetBarangays);

      return {
        id: row.id as string,
        reference_code: row.reference_code as string,
        bulletin_type: row.bulletin_type as BulletinType,
        title: row.title as string,
        target_barangays: targetBarangays,
        content: row.content as string,
        cluster_key: (row.cluster_key as string | null) ?? null,
        status: row.status as BulletinDbStatus,
        expires_at: (row.expires_at as string | null) ?? null,
        issued_by: (row.issued_by as string | null) ?? null,
        issued_by_name: row.issued_by_name as string,
        created_at: row.created_at as string,
        updated_at: row.updated_at as string,
        lifecycle: computeBulletinLifecycle(
          row.status as BulletinDbStatus,
          (row.expires_at as string | null) ?? null
        ),
        recipient_count: recipientCount,
        summary_taglish: (row.summary_taglish as string | null) ?? null,
        summary_has_outbreak:
          typeof row.summary_has_outbreak === "boolean"
            ? row.summary_has_outbreak
            : null,
        summarized_at: (row.summarized_at as string | null) ?? null,
      } satisfies OcvasBulletin;
    })
  );

  return enriched;
}

// Check for active cluster lock (hard block) or overlapping barangay warnings (soft confirmation).
export function checkActiveZoneConflict(
  existingBulletins: OcvasBulletin[],
  options: {
    bulletinType: BulletinType;
    targetBarangays: string[];
    clusterKey?: string | null;
    excludeBulletinId?: string | null;
  }
): ZoneConflictResult {
  if (options.bulletinType !== "early_warning") {
    return {
      hasConflict: false,
      isHardBlock: false,
      coexistingWarnings: [],
      overlappingBarangays: [],
    };
  }

  const normalizedTargets = new Set(
    options.targetBarangays.map((b) => b.trim().toLowerCase())
  );

  const coexistingWarnings: OcvasBulletin[] = [];
  const overlappingSet = new Set<string>();

  for (const item of existingBulletins) {
    if (options.excludeBulletinId && item.id === options.excludeBulletinId) {
      continue;
    }
    if (item.bulletin_type !== "early_warning") continue;
    if (item.lifecycle === "archived" || item.lifecycle === "expired") {
      continue;
    }

    // hard block: same spatial outbreak cluster already has an active Early Warning
    if (
      options.clusterKey &&
      item.cluster_key &&
      item.cluster_key === options.clusterKey
    ) {
      return {
        hasConflict: true,
        isHardBlock: true,
        conflictingBulletin: item,
        coexistingWarnings: [item],
        overlappingBarangays: item.target_barangays,
        reason: "cluster",
      };
    }

    // soft overlap: another active Early Warning exists in one or more target barangays
    if (normalizedTargets.size > 0) {
      const overlap = item.target_barangays.filter((b) =>
        normalizedTargets.has(b.trim().toLowerCase())
      );
      if (overlap.length > 0) {
        coexistingWarnings.push(item);
        overlap.forEach((b) => overlappingSet.add(b));
      }
    }
  }

  if (coexistingWarnings.length > 0) {
    return {
      hasConflict: true,
      isHardBlock: false,
      conflictingBulletin: coexistingWarnings[0],
      coexistingWarnings,
      overlappingBarangays: Array.from(overlappingSet),
      reason: "barangay",
    };
  }

  return {
    hasConflict: false,
    isHardBlock: false,
    coexistingWarnings: [],
    overlappingBarangays: [],
  };
}

// publish a new Early Warning or Voluntary Reference Article.
export async function publishOcvasBulletin(
  input: PublishBulletinInput
): Promise<OcvasBulletin> {
  const { data: refCode, error: refError } = await supabase.rpc(
    "next_bulletin_reference_code"
  );

  if (refError || !refCode) {
    throw new Error(
      refError?.message || "Unable to generate bulletin reference code."
    );
  }

  const { data, error } = await supabase
    .from("ocvas_bulletins")
    .insert({
      reference_code: refCode,
      bulletin_type: input.bulletinType,
      title: input.title.trim(),
      target_barangays: input.targetBarangays,
      content: input.content.trim(),
      cluster_key:
        input.bulletinType === "early_warning"
          ? (input.clusterKey ?? null)
          : null,
      status: "active",
      expires_at: input.expiresAt,
      issued_by: input.issuedById,
      issued_by_name: input.issuedByName,
    })
    .select("*")
    .single();

  if (error) {
    if (error.message.includes("uniq_active_cluster_early_warning")) {
      throw new Error(
        "Another officer already published an active Early Warning for this outbreak cluster. Refresh the feed to update or archive the existing alert."
      );
    }
    throw new Error(`Failed to publish bulletin: ${error.message}`);
  }

  const bulletinId = data.id as string;
  await summarizeOcvasBulletin(bulletinId);

  const recipientCount = await resolveRecipientCount(input.targetBarangays);

  return {
    id: bulletinId,
    reference_code: data.reference_code as string,
    bulletin_type: data.bulletin_type as BulletinType,
    title: data.title as string,
    target_barangays: (data.target_barangays as string[]) ?? [],
    content: data.content as string,
    cluster_key: (data.cluster_key as string | null) ?? null,
    status: data.status as BulletinDbStatus,
    expires_at: (data.expires_at as string | null) ?? null,
    issued_by: (data.issued_by as string | null) ?? null,
    issued_by_name: data.issued_by_name as string,
    created_at: data.created_at as string,
    updated_at: data.updated_at as string,
    lifecycle: computeBulletinLifecycle(
      data.status as BulletinDbStatus,
      (data.expires_at as string | null) ?? null
    ),
    recipient_count: recipientCount,
    summary_taglish: (data.summary_taglish as string | null) ?? null,
    summary_has_outbreak:
      typeof data.summary_has_outbreak === "boolean"
        ? data.summary_has_outbreak
        : null,
    summarized_at: (data.summarized_at as string | null) ?? null,
  };
}

export async function updateOcvasBulletinWithLock(
  input: UpdateBulletinInput
): Promise<void> {
  const { data, error } = await supabase
    .from("ocvas_bulletins")
    .update({
      bulletin_type: input.bulletinType,
      title: input.title.trim(),
      target_barangays: input.targetBarangays,
      content: input.content.trim(),
      expires_at: input.expiresAt,
      ...(input.status ? { status: input.status } : {}),
    })
    .eq("id", input.id)
    .eq("updated_at", input.expectedUpdatedAt)
    .select("id");

  if (error) {
    if (error.message.includes("CONFLICT_ACTIVE_BARANGAY_WARNING")) {
      throw new Error(
        "Cannot save: the selected barangays overlap with another active Early Warning."
      );
    }
    throw new Error(`Failed to update bulletin: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error(
      "CONCURRENT_EDIT_CONFLICT: This bulletin was modified by another OCVAS officer. Please reload the latest version before saving."
    );
  }

  await summarizeOcvasBulletin(input.id);
}

export async function archiveOcvasBulletin(
  id: string,
  expectedUpdatedAt: string
): Promise<void> {
  const { data, error } = await supabase
    .from("ocvas_bulletins")
    .update({ status: "archived" })
    .eq("id", id)
    .eq("updated_at", expectedUpdatedAt)
    .select("id");

  if (error) {
    throw new Error(`Failed to archive bulletin: ${error.message}`);
  }

  if (!data || data.length === 0) {
    throw new Error(
      "CONCURRENT_EDIT_CONFLICT: This bulletin was updated by another user. Refresh the feed and try again."
    );
  }
}

export async function generateClusterWarningDraft(
  cluster: SpatialOutbreakCluster,
  insight?: GeminiClusterInsight
): Promise<BulletinDraftPayload> {
  const uniqueCrops = Array.from(
    new Set<string>(
      cluster.reports
        .map((r) => r.crop_type)
        .filter((crop): crop is string => Boolean(crop))
    )
  );
  const threatLabel =
    insight?.threatTitle ||
    `${uniqueCrops[0] || "Crop"} Pest/Disease Cluster`;
  const barangays = Array.from(new Set<string>(cluster.barangays));
  const atRiskNeighbors = Array.from(
    new Set<string>(insight?.atRiskNeighborBarangays ?? [])
  );
  const allTargetBarangays = Array.from(
    new Set<string>([...barangays, ...atRiskNeighbors])
  );

  const insightRecord = insight as
    | (GeminiClusterInsight & {
        containmentSummary?: string;
        fieldProtocol?: string;
      })
    | undefined;
  const fieldProtocol =
    insightRecord?.containmentSummary ?? insightRecord?.fieldProtocol ?? "";

  const { data, error } = await supabase.functions.invoke(
    "draft-bulletin",
    {
      body: {
        mode: "cluster_warning",
        threatLabel,
        barangays,
        atRiskNeighbors,
        crops: uniqueCrops,
        caseCount: cluster.reports.length,
        severityLevel: cluster.severityLevel,
        fieldProtocol,
      },
    }
  );

  if (!error && data?.title && data?.content) {
    return {
      bulletinType: "early_warning",
      title: String(data.title),
      targetBarangays: allTargetBarangays,
      content: String(data.content),
      clusterKey: cluster.id,
      suggestedExpiryDays:
        typeof data.suggestedExpiryDays === "number"
          ? data.suggestedExpiryDays
          : 7,
    };
  }

  console.warn(
    "[ALIS'TO Bulletin] Edge function fallback used for cluster warning:",
    error
  );

  const cropText =
    uniqueCrops.length > 0 ? uniqueCrops.join(" at ") : "mga pananim";

  return {
    bulletinType: "early_warning",
    title: `Early Warning: ${threatLabel}`,
    targetBarangays: allTargetBarangays,
    content: [
      `Abiso mula sa OCVAS Batangas City para sa mga magsasaka sa ${barangays.join(", ")}: Nakapagtala ng ${cluster.reports.length} kumpirmadong kaso ng ${threatLabel} na nakaaapekto sa ${cropText}.`,
      "",
      "Mga Dapat Gawin Agad:",
      "• Regular na suriin ang mga dahon at puno ng pananim tuwing umaga.",
      "• Agad na ihiwalay o alisin ang mga bahaging may sintomas upang hindi kumalat sa katabing taniman.",
      "• Iwasan ang labis na paggamit ng kemikal nang walang gabay mula sa agriculturist.",
      "",
      "Makipag-ugnayan sa OCVAS Batangas City o magpadala ng ulat sa ALIS'TO app para sa libreng inspeksyon at tulong teknikal.",
    ].join("\n"),
    clusterKey: cluster.id,
    suggestedExpiryDays: 7,
  };
}

export async function generateTopicArticleDraft(params: {
  topic: string;
  targetBarangays?: string[];
  availableSupplies?: string;
}): Promise<BulletinDraftPayload> {
  const targetBarangays = Array.from(
    new Set<string>(params.targetBarangays ?? [])
  );

  const { data, error } = await supabase.functions.invoke(
    "draft-bulletin",
    {
      body: {
        mode: "topic_article",
        topic: params.topic,
        barangays: targetBarangays,
        availableSupplies: params.availableSupplies ?? "",
      },
    }
  );

  if (!error && data?.title && data?.content) {
    return {
      bulletinType: "reference_article",
      title: String(data.title),
      targetBarangays,
      content: String(data.content),
      clusterKey: null,
      suggestedExpiryDays: null,
    };
  }

  console.warn(
    "[ALIS'TO Bulletin] Edge function fallback used for topic article:",
    error
  );

  const areaText =
    targetBarangays.length > 0
      ? `mga magsasaka sa Brgy. ${targetBarangays.join(", ")}`
      : "lahat ng magsasaka sa Batangas City";

  const supplyLine = params.availableSupplies?.trim()
    ? `Maaari ring makipag-ugnayan sa tanggapan ng OCVAS Batangas City para sa ${params.availableSupplies.trim()}.`
    : "Para sa libreng konsultasyon at gabay sa bukid, magtanong sa ALIS'TO o bumisita sa tanggapan ng OCVAS Batangas City.";

  return {
    bulletinType: "reference_article",
    title: `Karagdagang Kaalaman: ${params.topic.trim()}`,
    targetBarangays,
    content: [
      `Para sa ${areaText}, mahalaga ang maagap na pangangalaga upang mapanatiling malusog ang ani at maiwasan ang pagkalat ng peste at sakit kaugnay ng ${params.topic.trim()}.`,
      "",
      "Mga Hakbang sa Pag-iwas at Pagkontrol:",
      "• Ugaliin ang regular na pag-iikot at pag-inspeksyon sa taniman upang maagang makita ang mga sintomas.",
      "• Panatilihing malinis ang paligid ng taniman at alisin ang mga damo o tuyong bahagi na maaaring pamahayan ng peste.",
      "• Gumamit ng balanseng pataba at tamang patubig upang lumakas ang resistensya ng pananim.",
      "",
      supplyLine,
    ].join("\n"),
    clusterKey: null,
    suggestedExpiryDays: null,
  };
}

// for maya's speech bubble
export async function summarizeOcvasBulletin(bulletinId: string): Promise<void> {
  if (!bulletinId) return;

  try {
    const { data, error } = await supabase.functions.invoke("summarize-bulletin", {
      body: { bulletinId },
    });

    if (error) {
      console.error("Failed to summarize OCVAS bulletin:", error);
      return;
    }

    if (data && typeof data === "object" && "error" in data && data.error) {
      console.error("summarize-bulletin returned error:", data.error);
    }
  } catch (err) {
    console.error("Unexpected error invoking summarize-bulletin:", err);
  }
}