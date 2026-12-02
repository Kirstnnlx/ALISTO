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
  conflictingBulletin?: OcvasBulletin;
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
      } satisfies OcvasBulletin;
    })
  );

  return enriched;
}

// check if any active, non-expired Early Warning already covers the given cluster or barangays.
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
    return { hasConflict: false, overlappingBarangays: [] };
  }

  const normalizedTargets = new Set(
    options.targetBarangays.map((b) => b.trim().toLowerCase())
  );

  for (const item of existingBulletins) {
    if (options.excludeBulletinId && item.id === options.excludeBulletinId) {
      continue;
    }
    if (item.bulletin_type !== "early_warning") continue;
    if (item.lifecycle === "archived" || item.lifecycle === "expired") {
      continue;
    }

    if (
      options.clusterKey &&
      item.cluster_key &&
      item.cluster_key === options.clusterKey
    ) {
      return {
        hasConflict: true,
        conflictingBulletin: item,
        overlappingBarangays: item.target_barangays,
        reason: "cluster",
      };
    }

    if (normalizedTargets.size > 0) {
      const overlap = item.target_barangays.filter((b) =>
        normalizedTargets.has(b.trim().toLowerCase())
      );
      if (overlap.length > 0) {
        return {
          hasConflict: true,
          conflictingBulletin: item,
          overlappingBarangays: overlap,
          reason: "barangay",
        };
      }
    }
  }

  return { hasConflict: false, overlappingBarangays: [] };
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
          ? input.clusterKey ?? null
          : null,
      status: "active",
      expires_at: input.expiresAt,
      issued_by: input.issuedById,
      issued_by_name: input.issuedByName,
    })
    .select("*")
    .single();

  if (error) {
    if (
      error.message.includes("CONFLICT_ACTIVE_BARANGAY_WARNING") ||
      error.message.includes("uniq_active_cluster_early_warning")
    ) {
      throw new Error(
        "Another officer already published an active Early Warning for this zone or barangay. Refresh the feed to update or archive the existing alert."
      );
    }
    throw new Error(`Failed to publish bulletin: ${error.message}`);
  }

  const recipientCount = await resolveRecipientCount(input.targetBarangays);

  return {
    id: data.id as string,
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

async function invokeDraftBulletinEdgeFunction(
  payload: Record<string, unknown>
): Promise<{
  title: string;
  content: string;
  suggestedExpiryDays: number | null;
} | null> {
  const { data, error } = await supabase.functions.invoke(
    "draft-ocvas-bulletin",
    { body: payload }
  );

  if (error || !data || typeof data !== "object") {
    return null;
  }

  const typed = data as {
    title?: string;
    content?: string;
    suggestedExpiryDays?: number | null;
  };

  if (!typed.title || !typed.content) return null;
  return {
    title: typed.title,
    content: typed.content,
    suggestedExpiryDays:
      typeof typed.suggestedExpiryDays === "number"
        ? typed.suggestedExpiryDays
        : null,
  };
}

export async function generateClusterWarningDraft(
  cluster: SpatialOutbreakCluster,
  insight?: GeminiClusterInsight | null,
  availableSupplies?: string
): Promise<BulletinDraftPayload> {
  const barangays = Array.from(
    new Set([
      ...cluster.barangays,
      ...(insight?.atRiskNeighborBarangays ?? []),
    ])
  );
  const crops = Array.from(
    new Set(cluster.reports.map((r) => r.crop_type).filter(Boolean))
  );
  const threatLabel =
    insight?.threatTitle ||
    `${crops[0] || "Crop"} Pest/Disease Cluster (${cluster.barangays[0]})`;

  const aiResult = await invokeDraftBulletinEdgeFunction({
    mode: "cluster_warning",
    threatLabel,
    barangays: cluster.barangays,
    atRiskNeighbors: insight?.atRiskNeighborBarangays ?? [],
    crops,
    caseCount: cluster.reports.length,
    severityLevel: cluster.severityLevel,
    fieldProtocol: insight?.fieldProtocol || insight?.summary,
    availableSupplies,
  });

  if (aiResult) {
    return {
      clusterKey: cluster.id,
      bulletinType: "early_warning",
      title: aiResult.title,
      targetBarangays: barangays,
      content: aiResult.content,
      suggestedExpiryDays:
        aiResult.suggestedExpiryDays ??
        (cluster.severityLevel === "critical" ? 14 : 7),
    };
  }

  // deterministic fallback if Edge Function is temporarily unreachable
  return {
    clusterKey: cluster.id,
    bulletinType: "early_warning",
    title: `Early Warning: ${threatLabel}`,
    targetBarangays: barangays,
    content: `Abiso mula sa OCVAS Batangas City: Nakapagtala ng ${cluster.reports.length} magkakalapit na kaso sa ${cluster.barangays.join(", ")} (${crops.join(", ") || "pananim"}). Pinapayuhan ang mga magsasaka na agad suriin ang kanilang taniman, ihiwalay ang mga apektadong halaman, at makipag-ugnayan sa OCVAS sa pamamagitan ng ALIS'TO portal para sa kaukulang tulong teknikal.`,
    suggestedExpiryDays: cluster.severityLevel === "critical" ? 14 : 7,
  };
}

// generate a proactive Voluntary Reference Article draft by topic/crop via Edge Function
export async function generateTopicArticleDraft(options: {
  topic: string;
  targetBarangays: string[];
  availableSupplies?: string;
}): Promise<BulletinDraftPayload> {
  const aiResult = await invokeDraftBulletinEdgeFunction({
    mode: "topic_article",
    topic: options.topic,
    barangays: options.targetBarangays,
    availableSupplies: options.availableSupplies,
  });

  if (aiResult) {
    return {
      clusterKey: null,
      bulletinType: "reference_article",
      title: aiResult.title,
      targetBarangays: options.targetBarangays,
      content: aiResult.content,
      suggestedExpiryDays: null,
    };
  }

  const areaLabel =
    options.targetBarangays.length > 0
      ? options.targetBarangays.join(", ")
      : "lahat ng barangay sa Batangas City";

  return {
    clusterKey: null,
    bulletinType: "reference_article",
    title: `Sangguniang Artikulo: ${options.topic}`,
    targetBarangays: options.targetBarangays,
    content: `Sangguniang Artikulo: Para sa mga magsasaka sa ${areaLabel}, ugaliin ang regular na pag-inspeksyon ng taniman, tamang sanitasyon, at balanseng pag-aabono upang maiwasan ang pagkalat ng peste at sakit sa ${options.topic}. Maaaring magtanong sa ALIS'TO o bumisita sa tanggapan ng OCVAS Batangas City para sa karagdagang gabay.`,
    suggestedExpiryDays: null,
  };
}