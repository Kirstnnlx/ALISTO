import {
  buildMayaOutbreakMessage,
  extractBulletinTopic,
  formatLatestReportStatusMessage,
  isOutbreakBulletin,
  type LatestReportItem,
  type OcvasBulletinRow,
} from "./mayaHelpers";

export type MayaPose = "joyful" | "thoughtful" | "alert" | "cheerful" | "harvest";

export type FarmerNotificationItem = {
  id: string;
  category:
    | "report_status"
    | "expert_assigned"
    | "revisit"
    | "resource"
    | "bulletin"
    | string;
  title: string;
  body: string;
  barangay?: string | null;
  report_id?: string | null;
  bulletin_id?: string | null;
  read_at?: string | null;
  created_at: string;
};

export type MayaBubbleResult = {
  tier: "1" | "2a" | "2b" | "3" | "4" | "5";
  pose: MayaPose;
  message: string;
  ctaLabel?: string;
  targetRoute?: string;
  dismissKey?: string;
};

type ResolveMayaStateInput = {
  farmerBarangay?: string | null;
  activeBulletins?: OcvasBulletinRow[];
  unreadNotifications?: FarmerNotificationItem[];
  latestReport?: LatestReportItem | null;
  hasAnyReports?: boolean;
  activeFormStep?: string | null;
  dismissedKeys?: Set<string>;
  now?: Date;
};

function isBulletinActive(b: OcvasBulletinRow, now: Date): boolean {
  const status = (b.status ?? "").toLowerCase();
  if (status && status !== "published" && status !== "active") {
    return false;
  }
  if (b.expires_at && new Date(b.expires_at).getTime() <= now.getTime()) {
    return false;
  }
  return true;
}

function appliesToFarmerBarangay(
  b: OcvasBulletinRow,
  farmerBarangay?: string | null
): boolean {
  const targets = b.target_barangays ?? [];
  if (targets.length === 0) return true;
  if (!farmerBarangay?.trim()) return true;
  const fBrgy = farmerBarangay.trim().toLowerCase();
  return targets.some((t) => t.trim().toLowerCase() === fBrgy);
}

export function resolveMayaState({
  farmerBarangay,
  activeBulletins = [],
  unreadNotifications = [],
  latestReport = null,
  hasAnyReports = false,
  activeFormStep,
  dismissedKeys = new Set<string>(),
  now = new Date(),
}: ResolveMayaStateInput): MayaBubbleResult {
  const relevantBulletins = activeBulletins
    .filter((b) => isBulletinActive(b, now) && appliesToFarmerBarangay(b, farmerBarangay))
    .sort((a, b) =>
      (b.updated_at ?? b.created_at ?? "").localeCompare(
        a.updated_at ?? a.created_at ?? ""
      )
    );

  // Tier 1: Active Outbreak Bulletin
  const outbreakBulletin = relevantBulletins.find((b) => {
    const key = `bulletin:${b.id}:${b.updated_at ?? ""}`;
    if (dismissedKeys.has(key)) return false;
    return Boolean(b.summary_has_outbreak) || isOutbreakBulletin(b);
  });

  if (outbreakBulletin) {
    const summary = outbreakBulletin.summary_taglish?.trim();
    const message =
      summary || buildMayaOutbreakMessage(outbreakBulletin, farmerBarangay);

    return {
      tier: "1",
      pose: "alert",
      message,
      ctaLabel: "Buksan ang Abiso",
      targetRoute: `/bulletins/${outbreakBulletin.id}`,
      dismissKey: `bulletin:${outbreakBulletin.id}:${outbreakBulletin.updated_at ?? ""}`,
    };
  }

  // Tier 2A: Unread Actionable Notifications (revisit, resource, expert_assigned, report_status)
  const actionableCategories = new Set([
    "revisit",
    "resource",
    "expert_assigned",
    "report_status",
  ]);
  const nextActionableNotif = unreadNotifications.find((n) => {
    if (n.read_at) return false;
    if (!actionableCategories.has(n.category)) return false;
    return !dismissedKeys.has(`notif:${n.id}`);
  });

  if (nextActionableNotif) {
    const pose: MayaPose =
      nextActionableNotif.category === "resource" ? "harvest" : "cheerful";

    return {
      tier: "2a",
      pose,
      message: nextActionableNotif.body,
      ctaLabel: "Tingnan ang Report",
      targetRoute: nextActionableNotif.report_id
        ? `/reports/${nextActionableNotif.report_id}`
        : "/reports",
      dismissKey: `notif:${nextActionableNotif.id}`,
    };
  }

  // Tier 2B: Current Status of Latest Report
  if (latestReport) {
    const statusLower = (latestReport.status ?? "").toLowerCase();
    const isFinished = statusLower === "resolved" || statusLower === "closed";
    const reportKey = `report:${latestReport.id}:${latestReport.status ?? ""}`;

    if (!isFinished && !dismissedKeys.has(reportKey)) {
      const hasCropOrHarvestContext =
        statusLower === "assessed" ||
        (Array.isArray(latestReport.crops) && latestReport.crops.length > 0);

      return {
        tier: "2b",
        pose: hasCropOrHarvestContext ? "harvest" : "cheerful",
        message: formatLatestReportStatusMessage(latestReport),
        ctaLabel: "Buksan ang Report",
        targetRoute: `/reports/${latestReport.id}`,
        dismissKey: reportKey,
      };
    }
  }

  // Tier 3: Other Active / Unread Bulletin
  const regularBulletin = relevantBulletins.find((b) => {
    const key = `bulletin:${b.id}:${b.updated_at ?? ""}`;
    return !dismissedKeys.has(key);
  });

  if (regularBulletin) {
    const summary = regularBulletin.summary_taglish?.trim();
    const topic = extractBulletinTopic(regularBulletin);
    const title = regularBulletin.title?.trim();
    const message =
      summary ||
      (title
        ? `May bagong abiso mula sa OCVAS: ${title}.`
        : `May bagong abiso mula sa OCVAS tungkol sa ${topic}.`);

    return {
      tier: "3",
      pose: "cheerful",
      message,
      ctaLabel: "Basahin ang Abiso",
      targetRoute: `/bulletins/${regularBulletin.id}`,
      dismissKey: `bulletin:${regularBulletin.id}:${regularBulletin.updated_at ?? ""}`,
    };
  }

  // Tier 4: Active Form / Reporting Guidance
  if (activeFormStep) {
    return {
      tier: "4",
      pose: "thoughtful",
      message:
        "Piliin nang malinaw ang crop, lokasyon o barangay, at problema sa sakahan para mabilis masuri ng expert.",
    };
  }

  // Tier 5: Default / All Caught Up / New User Onboarding
  const brgySuffix = farmerBarangay?.trim() ? ` sa ${farmerBarangay.trim()}` : "";
  const hasReports = Boolean(latestReport) || Boolean(hasAnyReports);

  if (!hasReports) {
    return {
      tier: "5",
      pose: "joyful",
      message: `Kumusta${brgySuffix}! Wala ka pang naisusumiteng report—puwede kang mag-report agad kung may napansin kang peste, sakit, o problema sa pananim.`,
      ctaLabel: "Gumawa ng Report",
      targetRoute: "/reports/new",
    };
  }

  return {
    tier: "5",
    pose: "joyful",
    message: `Kumusta${brgySuffix}! Walang urgent na abiso ngayon—puwede mong silipin ang status ng iyong mga report anumang oras.`,
  };
}