import { useEffect, useState } from "react";
import { ArrowDown } from "lucide-react";
import type { OcvasBulletinItem } from "../../lib/services/farmer";
import type { TrackerReportStatus } from "./FarmerReportTracker";

export type MayaPose =
  | "joyful"
  | "thoughtful"
  | "alert"
  | "cheerful"
  | "harvest";

export type LatestReportSummary = {
  title: string;
  status: TrackerReportStatus | string;
  referenceNo?: string;
  revisitDate?: string | null;
};

type FarmerWelcomeSectionProps = {
  name: string | null;
  barangay: string | null;
  bulletins?: OcvasBulletinItem[];
  totalReports?: number;
  hasActiveReport?: boolean;
  latestReport?: LatestReportSummary | null;
};

type MayaBubbleState = {
  eyebrow: string;
  message: string;
  pose: MayaPose;
  showAdvisoryJump: boolean;
};

type BulletinWithAiFields = OcvasBulletinItem & {
  summaryTaglish?: string | null;
  summaryHasOutbreak?: boolean | null;
  clusterKey?: string | null;
  summary_taglish?: string | null;
  summary_has_outbreak?: boolean | null;
  cluster_key?: string | null;
};

const POSE_IMAGES: Record<MayaPose, string> = {
  joyful: "/images/mascot/maya-welcome.webp",
  thoughtful: "/images/mascot/maya-thoughtful.webp",
  alert: "/images/mascot/maya-alert.webp",
  cheerful: "/images/mascot/maya-cheerful.webp",
  harvest: "/images/mascot/maya-harvest.webp",
};

const TOPIC_MATCHERS: Array<{ label: string; terms: string[] }> = [
  { label: "fall armyworm", terms: ["fall armyworm", "armyworm", "harabas"] },
  { label: "rice blast", terms: ["rice blast", "blast"] },
  { label: "african swine fever", terms: ["african swine fever", "asf"] },
  { label: "pest infestation", terms: ["pest", "peste", "insekto", "daga"] },
  {
    label: "plant disease",
    terms: ["disease", "sakit ng halaman", "blight", "rot"],
  },
];

function getSummaryTaglish(b: BulletinWithAiFields): string {
  return (b.summaryTaglish ?? b.summary_taglish ?? "").trim();
}

function getSummaryHasOutbreak(b: BulletinWithAiFields): boolean | undefined {
  if (typeof b.summaryHasOutbreak === "boolean") {
    return b.summaryHasOutbreak;
  }
  if (typeof b.summary_has_outbreak === "boolean") {
    return b.summary_has_outbreak;
  }
  return undefined;
}

function getClusterKey(b: BulletinWithAiFields): string | null {
  return b.clusterKey ?? b.cluster_key ?? null;
}

function isBulletinOutbreak(b: BulletinWithAiFields): boolean {
  const outbreakFlag = getSummaryHasOutbreak(b);
  if (typeof outbreakFlag === "boolean") {
    return outbreakFlag;
  }

  const haystack = `${b.title ?? ""} ${b.content ?? ""}`.toLowerCase();
  const clusterKey = getClusterKey(b);
  const hasCluster =
    typeof clusterKey === "string" && clusterKey.trim().length > 0;

  return hasCluster || haystack.includes("outbreak");
}

function extractOutbreakTopic(b: BulletinWithAiFields): string {
  const haystack = `${b.title ?? ""} ${b.content ?? ""}`.toLowerCase();

  for (const matcher of TOPIC_MATCHERS) {
    if (matcher.terms.some((term) => haystack.includes(term))) {
      return matcher.label;
    }
  }

  const cleanTitle = b.title?.trim();
  if (cleanTitle) return cleanTitle;

  return "posibleng outbreak";
}

function normalizeMayaReportStatus(rawStatus?: string | null):
  | "submitted"
  | "reviewing"
  | "needs_info"
  | "resolved"
  | "rejected" {
  const s = (rawStatus ?? "submitted").toLowerCase();
  if (s === "rejected") return "rejected";
  if (s === "needs_info") return "needs_info";
  if (s === "verified" || s === "resolved") return "resolved";
  if (s === "under_review" || s === "reviewing") return "reviewing";
  return "submitted";
}

function formatVisitDate(date?: string | null): string {
  if (!date) return "";
  const parsed = new Date(date.includes("T") ? date : `${date}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("fil-PH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(parsed);
}

function buildLatestReportBubble(
  firstName: string,
  latestReport: LatestReportSummary,
): MayaBubbleState {
  const status = normalizeMayaReportStatus(latestReport.status);
  const refLabel = latestReport.referenceNo?.trim()
    ? ` (${latestReport.referenceNo.trim()})`
    : "";
  const visitDateText =
    status !== "rejected" ? formatVisitDate(latestReport.revisitDate) : "";

  if (visitDateText) {
    return {
      eyebrow: "Pagbisita sa Bukid",
      message: `${firstName}, may nakatakdang pagbisita sa bukid sa ${visitDateText} para sa ulat mo${refLabel}.`,
      pose: "cheerful",
      showAdvisoryJump: false,
    };
  }

  switch (status) {
    case "needs_info":
      return {
        eyebrow: "Dagdag na Detalye",
        message: `${firstName}, may hinihinging dagdag na detalye o larawan para sa ulat mo${refLabel}.`,
        pose: "thoughtful",
        showAdvisoryJump: false,
      };
    case "rejected":
      return {
        eyebrow: "Update sa Ulat",
        message: `${firstName}, hindi tinanggap ang ulat mo${refLabel}. Puwede kang magsumite ng bagong ulat kung may napansin pa sa bukid.`,
        pose: "cheerful",
        showAdvisoryJump: false,
      };
    case "reviewing":
      return {
        eyebrow: "Sinusuri na",
        message: `${firstName}, sinusuri na ng OCVAS ang ulat mo${refLabel}.`,
        pose: "cheerful",
        showAdvisoryJump: false,
      };
    case "resolved":
      return {
        eyebrow: "May Resulta na",
        message: `${firstName}, tapos na ang pagsusuri sa ulat mo${refLabel}. Salamat sa pagpapaalam sa amin!!`,
        pose: "harvest",
        showAdvisoryJump: false,
      };
    case "submitted":
    default:
      return {
        eyebrow: "Ulat Mo",
        message: `${firstName}, natanggap na namin ang ulat mo${refLabel} at nakapila na para masuri.`,
        pose: "cheerful",
        showAdvisoryJump: false,
      };
  }
}

function buildMayaBubble(params: {
  firstName: string;
  barangay: string | null;
  bulletins: BulletinWithAiFields[];
  totalReports: number;
  hasActiveReport: boolean;
  latestReport?: LatestReportSummary | null;
}): MayaBubbleState {
  const {
    firstName,
    barangay,
    bulletins,
    totalReports,
    hasActiveReport,
    latestReport,
  } = params;

  const brgyLabel = barangay?.trim() ? `Brgy. ${barangay.trim()}` : "inyong lugar";

  // 1. Outbreak bulletin priority
  const outbreakBulletin = bulletins.find((b) => isBulletinOutbreak(b));
  if (outbreakBulletin) {
    const cachedSummary = getSummaryTaglish(outbreakBulletin);
    const targetBrgy =
      barangay?.trim() && !outbreakBulletin.isCityWide
        ? `Brgy. ${barangay.trim()}`
        : brgyLabel;
    const topic = extractOutbreakTopic(outbreakBulletin);

    return {
      eyebrow: "Babala sa Outbreak",
      message:
        cachedSummary ||
        `${firstName}, may ulat ng ${topic} para sa ${targetBrgy}. Silipin ang abiso sa ibaba para sa gabay.`,
      pose: "alert",
      showAdvisoryJump: true,
    };
  }

  // 2. Active OCVAS bulletins
  if (bulletins.length > 0) {
    const primary = bulletins[0];
    const cachedSummary = getSummaryTaglish(primary);
    const hasBarangaySpecific =
      Boolean(barangay) && bulletins.some((b) => !b.isCityWide);

    if (cachedSummary && bulletins.length === 1) {
      return {
        eyebrow: "Paalala ng OCVAS",
        message: cachedSummary,
        pose: "cheerful",
        showAdvisoryJump: true,
      };
    }

    if (bulletins.length === 1) {
      return {
        eyebrow: "Paalala ng OCVAS",
        message: hasBarangaySpecific
          ? `${firstName}, may bagong paalala para sa mga magsasaka ng ${brgyLabel}. Silipin natin!`
          : `${firstName}, may bagong paalala ang OCVAS para sa buong lungsod. Silipin natin!`,
        pose: "cheerful",
        showAdvisoryJump: true,
      };
    }

    return {
      eyebrow: "Mga Paalala ng OCVAS",
      message: hasBarangaySpecific
        ? `${firstName}, may ${bulletins.length} bagong paalala para sa mga magsasaka ng ${brgyLabel}. Silipin natin!`
        : `${firstName}, may ${bulletins.length} bagong paalala ang OCVAS. Silipin natin!`,
      pose: "cheerful",
      showAdvisoryJump: true,
    };
  }

  // 3. Farmer-friendly latest report status
  if (latestReport) {
    return buildLatestReportBubble(firstName, latestReport);
  }

  // 4. New farmer with no reports yet
  if (totalReports === 0) {
    return {
      eyebrow: "Maligayang Pagdating",
      message: barangay
        ? `Maligayang pagdating, ${firstName}! Nandito lang ako kung may napansin ka sa pananim o hayop sa Brgy. ${barangay}.`
        : `Maligayang pagdating, ${firstName}! Nandito lang ako kung may napansin ka sa iyong pananim o hayop.`,
      pose: "joyful",
      showAdvisoryJump: false,
    };
  }

  if (hasActiveReport) {
    return {
      eyebrow: "Sinusuri na",
      message: `${firstName}, sinusuri na ng taga-OCVAS ang iyong ulat.`,
      pose: "cheerful",
      showAdvisoryJump: false,
    };
  }

  // 5. Calm day
  return {
    eyebrow: "Kumusta, Magsasaka!",
    message: barangay
      ? `Magandang araw, ${firstName}! Patuloy na alagaan ang inyong mga pananim sa Brgy. ${barangay}.`
      : `Magandang araw, ${firstName}! Kumusta ang inyong mga pananim?`,
    pose: "joyful",
    showAdvisoryJump: false,
  };
}

export default function FarmerWelcomeSection({
  name,
  barangay,
  bulletins = [],
  totalReports = 0,
  hasActiveReport = false,
  latestReport = null,
}: FarmerWelcomeSectionProps) {
  const [isSmallScreen, setIsSmallScreen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsSmallScreen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const displayName = name?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  const bubble = buildMayaBubble({
    firstName,
    barangay,
    bulletins,
    totalReports,
    hasActiveReport,
    latestReport,
  });

  function scrollToAdvisories() {
    const target = document.getElementById("farmer-ocvas-advisories");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <section
      aria-labelledby="farmer-welcome-title"
      className="relative isolate -mt-[72px] overflow-hidden bg-[#FFF8EC] pt-[72px]"
    >
      {/* Palayan background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/backgrounds/palayan.jpg')",
        }}
      />

      {/* Warm sunset overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,235,194,0.92) 0%, rgba(255,240,211,0.73) 46%, rgba(255,248,236,0.24) 100%)",
        }}
      />

      {/* Main welcome container */}
      <div className="relative mx-auto max-w-[1450px] px-4 pb-8 pt-3 sm:px-10 sm:pb-16 sm:pt-10 lg:px-16">
        <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-center gap-2 sm:grid-cols-2 sm:gap-8">
          {/* Left: Welcome message */}
          <div className="relative z-10 min-w-0">
            <p className="mb-2.5 text-[9px] font-bold uppercase tracking-[0.08em] text-[#795D44] sm:mb-3 sm:text-sm">
              Maligayang pagdating sa ALIS'TO
            </p>

            <h1
              id="farmer-welcome-title"
              className="font-[family-name:var(--font-display)] text-[clamp(26px,7.2vw,36px)] font-extrabold leading-[1.08] tracking-tight text-[#493D50] sm:text-[64px] lg:text-[82px]"
            >
              Kumusta,
              <br />
              <span className="break-words text-[#617D30]">{firstName}!</span>
            </h1>

            <p className="mt-3.5 text-[11px] font-medium leading-[1.55] text-[#493D50] sm:mt-6 sm:max-w-[430px] sm:text-base">
              Mag-ulat at subaybayan ang iyong mga pananim upang manatiling
              handa sa mga banta.
            </p>
          </div>

          {/* Right: Maya mascot + Speech bubble */}
          <div className="relative z-10 flex min-w-0 flex-col items-center justify-end pt-4 sm:pt-16">
            <div
              role="status"
              aria-live="polite"
              className={`relative z-20 mb-[-6px] w-full max-w-[208px] rounded-[16px] border px-3 py-2 text-center shadow-[0_8px_24px_rgba(73,61,80,0.08)] sm:max-w-[300px] sm:rounded-[22px] sm:px-5 sm:py-4 ${
                bubble.pose === "alert"
                  ? "border-amber-300 bg-[#FFF8EB]/95"
                  : "border-[#E7DCC8] bg-[#FFFDF9]/95"
              }`}
            >
              <p className="mb-1 text-[8px] font-bold uppercase tracking-[0.06em] text-[#756353] sm:text-[10px]">
                {bubble.eyebrow}
              </p>

              <p className="text-[9.5px] font-medium leading-[1.42] text-[#493D50] sm:text-sm">
                {bubble.message}
              </p>

              {bubble.showAdvisoryJump && (
                <button
                  type="button"
                  onClick={scrollToAdvisories}
                  style={{
                    backgroundColor:
                      bubble.pose === "alert" ? "#9A3412" : "#617D30",
                    color: "#FFFAF0",
                    border: "none",
                    boxShadow: "none",
                    ...(isSmallScreen
                      ? {
                          fontSize: "10px",
                          padding: "5px 10px",
                          lineHeight: 1.1,
                        }
                      : {}),
                  }}
                  className="mt-1.5 inline-flex max-w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full font-bold transition-opacity hover:opacity-90 sm:mt-2 sm:px-3.5 sm:py-1.5 sm:text-xs"
                >
                  <span>Tingnan ang abiso</span>
                  <ArrowDown
                    size={isSmallScreen ? 10 : 12}
                    strokeWidth={2.5}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                </button>
              )}

              {/* Speech bubble tail */}
              <span
                aria-hidden="true"
                className={`absolute -bottom-[7px] right-7 h-3.5 w-3.5 rotate-45 border-b border-r sm:right-8 ${
                  bubble.pose === "alert"
                    ? "border-amber-300 bg-[#FFF8EB]"
                    : "border-[#E7DCC8] bg-[#FFFDF9]"
                }`}
              />
            </div>

            <img
              src={POSE_IMAGES[bubble.pose]}
              alt="Si Maya, ang mascot ng ALIS'TO"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallbackApplied) {
                  img.dataset.fallbackApplied = "true";
                  img.src = "/images/mascot/maya-welcome.webp";
                }
              }}
              className="relative z-10 w-full max-w-[165px] object-contain object-bottom drop-shadow-[0_10px_18px_rgba(65,50,30,0.15)] sm:max-w-[300px] lg:max-w-[380px]"
            />
          </div>
        </div>
      </div>

      {/* Soft cream transition */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-14 w-full"
        style={{
          background: "linear-gradient(to bottom, transparent, #FFF8EC)",
        }}
      />
    </section>
  );
}