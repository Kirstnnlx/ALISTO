import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Building2,
  CalendarClock,
  Check,
  CircleCheck,
  ClipboardList,
  ChevronDown,
  ChevronRight,
  Clock,
  PackageCheck,
  Plus,
  RefreshCw,
  X,
} from "lucide-react";

import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";
import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import ReportIllustration from "../../components/farmer/ReportIllustration";
import {
  getFarmerReports,
  parseExpertNotes,
  type FarmerReportItem,
} from "../../lib/services/farmer";
import { supabase } from "../../lib/supabase";

// TYPES

type ReportStatus = "submitted" | "reviewing" | "resolved" | "rejected";
type ReportFilter = "all" | "submitted" | "reviewing" | "resolved";

function getReportStatus(report: FarmerReportItem): ReportStatus {
  const raw = report.rawStatus.toLowerCase();
  if (raw === "rejected") {
    return "rejected";
  }
  if (raw === "resolved" || report.stage === 5) {
    return "resolved";
  }
  if (report.stage >= 2) {
    return "reviewing";
  }
  return "submitted";
}

function hasActiveRevisit(report: FarmerReportItem): boolean {
  const revisitDate = report.expertAssessment?.revisitDate;
  if (!revisitDate) return false;
  if (report.rawStatus.toLowerCase() === "rejected") return false;
  return report.expertAssessment?.revisitStatus !== "Follow-Up Completed";
}

function getNextStepGuidance(report: FarmerReportItem): {
  title: string;
  message: string;
  tone: "visit" | "aid" | "action" | "waiting";
} | null {
  const raw = report.rawStatus.toLowerCase();
  const assessment = report.expertAssessment;

  // Hide "Susunod na Hakbang" completely when rejected (Progreso ng Ulat shows the rejection reason)
  if (raw === "rejected") {
    return null;
  }

  // 1. Active scheduled farm revisit
  if (hasActiveRevisit(report) && assessment?.revisitDate) {
    return {
      title: "May Nakatakdang Pagbisita sa Sakahan",
      message: `Ihanda ang iyong sakahan para sa follow-up na pagbisita ng eksperto sa ${formatReportDate(assessment.revisitDate)}.`,
      tone: "visit",
    };
  }

  // 2. Approved OCVAS resource (shown alongside the Inaprubahang Tulong card)
  if (report.endorsedResource?.approvedResource) {
    const method = report.endorsedResource.fulfillmentMethod;
    const releaseDate = report.endorsedResource.releaseDate
      ? formatReportDate(report.endorsedResource.releaseDate)
      : "";

    if (raw === "resolved" || report.stage === 5) {
      return {
        title: "Naipamahagi na ang Tulong",
        message: `Naitala nang naibigay ang ${report.endorsedResource.approvedResource}${method ? ` (${method})` : ""}. Sundin ang tagubilin ng eksperto sa paggamit nito.`,
        tone: "aid",
      };
    }

    return {
      title: "Kunin o Hintayin ang Inaprubahang Tulong",
      message: `Nakahanda na ang ${report.endorsedResource.approvedResource}${method ? ` sa pamamagitan ng ${method}` : ""}${releaseDate ? ` sa ${releaseDate}` : ""}.`,
      tone: "aid",
    };
  }

  // 3. Stage 5: Resolved (without resource endorsement)
  if (raw === "resolved" || report.stage === 5) {
    return {
      title: "Nalutas na ang Ulat",
      message:
        "Natapos na ang pag-asikaso sa iyong ulat. Maaari kang magpasa ng bagong ulat kung bumalik ang problema sa pananim.",
      tone: "aid",
    };
  }

  // 4. Stage 4: Verified / Findings Validated
  if (raw === "verified" || report.stage === 4) {
    return {
      title: "Napatunayan na ang Pagsusuri",
      message: assessment?.recommendedAction
        ? "Sundin ang rekomendadong aksyon ng eksperto sa ibaba habang inihahanda ng OCVAS ang susunod na hakbang."
        : "Nakumpirma na ang pagsusuri sa iyong pananim at inihahanda na ng OCVAS ang kaukulang tulong.",
      tone: "aid",
    };
  }

  // 5. Stage 3: Needs Info or On-Site Inspection Underway
  if (raw === "needs_info" || report.stage === 3) {
    return {
      title: "Isinasagawa ang Pagsusuri sa Sakahan",
      message: report.expert
        ? `Papunta o kasalukuyang nagsasagawa ng on-site inspection si ${report.expert.name} sa iyong sakahan. Maghintay ng resulta ng pagsusuri.`
        : "Kasalukuyang isinasagawa ang on-site inspection sa iyong sakahan. Maghintay ng susunod na abiso.",
      tone: "visit",
    };
  }

  // 6. Stage 2: Under Review / Expert Assigned
  if (report.expert || report.stage === 2) {
    return {
      title: "Itinalaga na sa Eksperto",
      message: report.expert
        ? `Pinag-aaralan na ni ${report.expert.name} ang iyong ulat at ihahanda ang pagbisita sa iyong sakahan.`
        : "Naipasa na sa isang eksperto ang iyong ulat para sa pagsusuri.",
      tone: "waiting",
    };
  }

  // 7. Stage 1: Pending / Submitted
  return {
    title: "Naghihintay ng Pagsusuri ng OCVAS",
    message:
      "Natanggap na ang iyong ulat sa pila ng OCVAS at itatalaga ito sa isang eksperto sa lalong madaling panahon.",
    tone: "waiting",
  };
}

// REPORT PROGRESS STAGES (Mirrors the 5-Step OCVAS & Field Expert Checker)

function getProgressStages() {
  return [
    {
      title: "1. Natanggap at Nasuri ang Ulat",
      description:
        "Naitala na ang ulat sa pila ng OCVAS at hinihintay ang paunang kumpirmasyon.",
    },
    {
      title: "2. Itinalaga sa Eksperto",
      description:
        "Naipasa na sa eksperto para sa pagsusuri at pagtatakda ng pagbisita sa sakahan.",
    },
    {
      title: "3. Pagsusuri sa Sakahan (On-Site Inspection)",
      description:
        "Pinupuntahan at pisikal na sinusuri na ng eksperto ang apektadong pananim.",
    },
    {
      title: "4. Napatunayan at Inendorso ang Resulta",
      description:
        "Nakumpirma na ang pagsusuri at handa na para sa paglabas ng tulong ng OCVAS.",
    },
    {
      title: "5. Naibigay ang Tulong at Nalutas ang Ulat",
      description:
        "Naipamahagi na ang aprubadong tulong sa magsasaka at naisara na ang ulat.",
    },
  ];
}

// STATUS COLORS

const statusStyles: Record<
  ReportStatus,
  { label: string; background: string; color: string }
> = {
  submitted: {
    label: "Naisumite",
    background: "#F7E6DF",
    color: "#9A6257",
  },
  reviewing: {
    label: "Sinusuri",
    background: "#F9EDDC",
    color: "#946539",
  },
  resolved: {
    label: "Nalutas",
    background: "#EAF0E2",
    color: "#567345",
  },
  rejected: {
    label: "Sarado / Hindi Tinanggap",
    background: "#F2ECE7",
    color: "#795D44",
  },
};

function getStatusBadgeLabel(report: FarmerReportItem): string {
  if (report.rawStatus.toLowerCase() === "rejected") {
    return "Sarado / Hindi Tinanggap";
  }
  return statusStyles[getReportStatus(report)].label;
}

function getStatusHeaderColor(report: FarmerReportItem): string {
  if (report.rawStatus.toLowerCase() === "rejected") {
    return "#795D44";
  }
  return cardStatusColors[getReportStatus(report)];
}

// DATE-ONLY FORMATTER (e.g., "Dis 13, 2026")
function formatReportDate(date?: string | null) {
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

// DATE + TIME TIMESTAMP FORMATTER (e.g., "Dis 3, 2026, 9:34 PM")
function formatReportTimestamp(date?: string | null) {
  if (!date) return "";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return new Intl.DateTimeFormat("fil-PH", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Manila",
  }).format(parsed);
}

// ILLUSTRATED PAGE HEADER

function ReportsHeader() {
  return (
    <section
      className="
        relative isolate flex min-h-29
        items-center overflow-hidden
        rounded-2xl
        border border-[#DCC4B3]
        bg-[#F3DFD4]
        px-4 py-5
        sm:min-h-38.75
        sm:px-7 sm:py-6
      "
    >
      {/* SUNSET BACKGROUND */}

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20"
        style={{
          background:
            "linear-gradient(115deg, #FBEDE3 0%, #F3DED0 55%, #E9B69D 100%)",
        }}
      />

      {/* CUSTOM AGRICULTURAL ILLUSTRATION */}

      <svg
        viewBox="0 0 190 150"
        preserveAspectRatio="xMaxYMax meet"
        className="
          pointer-events-none absolute
          bottom-0 right-0 -z-10
          h-full w-[44%] sm:w-[46%]
        "
        aria-hidden="true"
      >
        <circle cx="140" cy="35" r="28" fill="#FBE2B4" />
        <path d="M0 150Q48 67 95 112Q144 56 190 88V150Z" fill="#C8AA93" />
        <path d="M18 150Q80 98 128 125Q164 95 190 107V150Z" fill="#A0A487" />
        <path d="M36 150Q120 117 190 130V150Z" fill="#82906B" />
        <path
          d="M91 150L128 125M119 150L148 128M148 150L169 130"
          stroke="#C4CCA7"
          strokeWidth="1.8"
          fill="none"
        />

        <g transform="translate(59 29)">
          <rect
            x="-8"
            y="12"
            width="65"
            height="88"
            rx="5"
            fill="#C68F77"
            transform="rotate(-17 20 45)"
          />

          <g transform="rotate(9 40 50)">
            <rect x="8" y="5" width="70" height="103" rx="7" fill="#B28B70" />
            <rect x="14" y="11" width="58" height="91" rx="3" fill="#FFF9EB" />
            <rect x="29" y="0" width="29" height="18" rx="5" fill="#675267" />

            {[34, 54, 74].map((y) => (
              <g key={y}>
                <rect
                  x="22"
                  y={y - 7}
                  width="11"
                  height="12"
                  rx="2"
                  fill="#DFE8CF"
                />
                <path
                  d={`M24 ${y - 1}l3 3l5 -7`}
                  stroke="#65814C"
                  strokeWidth="1.8"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d={`M40 ${y - 1}H64`}
                  stroke="#C7B29F"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        </g>

        <g stroke="#70875B" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M174 150V109M174 126L164 117M174 137L184 128" />
          <path d="M37 150V127M37 138L28 131" />
        </g>

        <g fill="#82966B">
          <ellipse
            cx="164"
            cy="117"
            rx="3"
            ry="7"
            transform="rotate(-40 164 117)"
          />
          <ellipse
            cx="184"
            cy="128"
            rx="3"
            ry="7"
            transform="rotate(40 184 128)"
          />
        </g>
      </svg>

      {/* HEADER TEXT */}

      <div className="relative max-w-[60%] sm:max-w-[62%]">
        <h1
          className="
            font-display
            text-[21px] font-extrabold
            leading-tight tracking-tight
            text-[#493548]
            sm:text-[30px]
          "
        >
          Aking mga Ulat
        </h1>

        <p
          className="
            mt-1.5 text-[12px]
            leading-relaxed text-[#5C4938]
            sm:mt-2 sm:text-[13px]
          "
        >
          Bawat ulat, may progreso.
        </p>
      </div>
    </section>
  );
}

const assistanceIllustrations: Record<
  string,
  "help" | "inspection" | "information" | "unsure"
> = {
  "Humingi ng Tulong": "help",
  "Magpasuri ng Problema": "inspection",
  "Magbigay ng Impormasyon": "information",
  "Humingi ng Impormasyon": "information",
  "Hindi Sigurado": "unsure",
  "Hindi Tiyak": "unsure",
};

function ReportPhotoIcon() {
  return (
    <svg
      viewBox="0 0 84 84"
      className="h-10 w-10 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      <rect
        x="24"
        y="8"
        width="48"
        height="61"
        rx="4"
        fill="#E8E2D8"
        stroke="#B8A48F"
        strokeWidth="1.8"
        transform="rotate(10 48 38)"
      />
      <rect
        x="9"
        y="9"
        width="55"
        height="66"
        rx="4"
        fill="#FFFFFF"
        stroke="#B8A48F"
        strokeWidth="1.8"
      />
      <rect x="14" y="14" width="45" height="46" rx="2" fill="#A8DCF2" />
      <circle cx="26" cy="26" r="7" fill="#FFD15A" />
      <path d="M14 48L29 33L43 46L50 36L59 46V60H14Z" fill="#91C46B" />
      <path d="M14 54L28 43L40 51L50 44L59 51V60H14Z" fill="#4C984B" />
      <path
        d="M17 17H39"
        stroke="#E8F8FF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M25 67H48"
        stroke="#C7B39E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// EXPANDED REPORT DETAILS AND ASSIGNED EXPERT

function ExpertFindings({ findings }: { findings: string }) {
  const recoveryPattern =
    /(Follow-Up Status:)[ \t]*(Recovered)(?=[ \t]*(?:\r?\n|$))/gi;
  const parts: { text: string; label?: string; status?: string }[] = [];
  let cursor = 0;

  for (const match of findings.matchAll(recoveryPattern)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      parts.push({ text: findings.slice(cursor, index) });
    }
    parts.push({ text: match[0], label: match[1], status: match[2] });
    cursor = index + match[0].length;
  }
  if (cursor < findings.length) {
    parts.push({ text: findings.slice(cursor) });
  }

  return (
    <div className="mt-2 space-y-2 rounded-[9px] border border-[#CEBCA9] bg-white px-3 py-2.5">
      <p className="text-[11px] font-bold text-[#795D44]">
        Resulta ng Pagsusuri
      </p>
      {parts.map((part, index) =>
        part.status ? (
          <div
            key={index}
            className="flex flex-wrap items-center justify-between gap-1.5 border-t border-[#E5DAD0] pt-2"
          >
            <span className="text-[12px] font-semibold text-[#403329]">
              {part.label}
            </span>
            <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-[#4F7040] px-2.5 py-1 text-[11px] font-bold text-white">
              <CircleCheck
                size={13}
                strokeWidth={2.2}
                className="shrink-0"
                aria-hidden="true"
              />
              {part.status}
            </span>
          </div>
        ) : part.text.trim() ? (
          <p
            key={index}
            className="whitespace-pre-wrap wrap-break-word text-[13px] leading-relaxed text-[#403329]"
          >
            {part.text.trim()}
          </p>
        ) : null,
      )}
    </div>
  );
}

function ReportDetails({ report }: { report: FarmerReportItem }) {
  const [showSubmittedDetails, setShowSubmittedDetails] = useState(false);

  // Re-run parser if `findings` still contains bracketed tags (safety net)
  const rawAssessment = report.expertAssessment;
  const assessment =
    rawAssessment?.findings &&
    /\[[A-Za-z0-9\s-]+\]\s*:/.test(rawAssessment.findings)
      ? parseExpertNotes(
          rawAssessment.findings,
          rawAssessment.revisitDate,
          rawAssessment.assessedAt,
        ).expertAssessment
      : rawAssessment;

  const hasExpertNotes = Boolean(
    assessment &&
    (assessment.findings ||
      assessment.recommendedAction ||
      assessment.revisitDate ||
      assessment.revisitStatus ||
      assessment.revisitNote),
  );
  const hasExpertSection = Boolean(report.expert || assessment);

  const findingsTimestamp =
    assessment?.findingsAt ?? assessment?.assessedAt ?? null;

  const nextStep = getNextStepGuidance(report);

  return (
    <div
      className="
        space-y-3
        border-t border-[#E0D7CF]
        bg-[#F6F3EF]
        px-3.5 pb-3 pt-3
        sm:px-5
      "
    >
      {/* ========================================== */}
      {/* 1. SUSUNOD NA HAKBANG (Hidden if Rejected) */}
      {/* ========================================== */}

      {nextStep && (
        <section
          aria-label="Susunod na Hakbang"
          className="overflow-hidden rounded-[12px] border border-[#B89B8E] bg-white"
        >
          <div className="flex items-center gap-2 bg-[#925E50] px-3.5 py-2.5 text-white sm:px-4">
            <CalendarClock
              size={16}
              strokeWidth={2.1}
              className="shrink-0"
              aria-hidden="true"
            />
            <h3 className="text-[12px] font-bold tracking-wide">
              Susunod na Hakbang
            </h3>
          </div>
          <div className="px-3.5 py-3 sm:px-4">
            <p className="text-[14px] font-bold leading-snug text-[#493D50]">
              {nextStep.title}
            </p>
            <p className="mt-1 text-[13px] leading-relaxed text-[#403329]">
              {nextStep.message}
            </p>
          </div>
        </section>
      )}

      {/* ====================================== */}
      {/* 2. APPROVED OCVAS RESOURCE CARD        */}
      {/* ====================================== */}

      {report.endorsedResource && (
        <section
          aria-label="Inaprubahang Tulong"
          className="overflow-hidden rounded-[12px] border border-[#BFAF9B] bg-white"
        >
          <div className="flex items-center gap-2 bg-[#79634B] px-3.5 py-2.5 text-white sm:px-4">
            <PackageCheck
              size={16}
              strokeWidth={2.1}
              className="shrink-0"
              aria-hidden="true"
            />
            <h3 className="text-[12px] font-bold tracking-wide">
              Inaprubahang Tulong (OCVAS)
            </h3>
          </div>
          <div className="px-3.5 py-3 sm:px-4">
            <p className="wrap-break-word text-[14px] font-bold leading-snug text-[#493D50] sm:text-[15px]">
              {report.endorsedResource.approvedResource}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[12px] text-[#594A3C]">
              {report.endorsedResource.fulfillmentMethod && (
                <span>
                  Paraan:{" "}
                  <strong className="font-semibold">
                    {report.endorsedResource.fulfillmentMethod}
                  </strong>
                </span>
              )}
              {report.endorsedResource.releaseDate && (
                <span className="rounded-full bg-[#79634B] px-2.5 py-1 text-[11px] font-bold text-white">
                  {formatReportDate(report.endorsedResource.releaseDate)}
                </span>
              )}
              {report.endorsedResource.endorsedAt && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#795D44]">
                  <Clock size={11} className="shrink-0" />
                  <span>
                    {formatReportTimestamp(report.endorsedResource.endorsedAt)}
                  </span>
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ====================================== */}
      {/* 3. UNIFIED EXPERT & ASSESSMENT CARD    */}
      {/* ====================================== */}

      {hasExpertSection && (
        <section className="overflow-hidden rounded-[12px] border border-[#B49A80] bg-[#EDE3D8]">
          {/* Assigned Expert Header (Only when assigned) */}
          {report.expert && (
            <div className="px-3.5 py-2.5 sm:px-4">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#795D44]">
                  Nakatalagang Eksperto
                </span>

                {assessment?.assignedAt && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#795D44]">
                    <Clock size={11} className="shrink-0" />
                    <span>{formatReportTimestamp(assessment.assignedAt)}</span>
                  </span>
                )}
              </div>

              <p className="mt-1 wrap-break-word text-[16px] font-bold leading-snug text-[#403329] sm:text-[17px]">
                {report.expert.name}
              </p>

              {report.expert.specialization && (
                <div className="mt-1 space-y-1 text-[12px] leading-snug text-[#594A3C]">
                  <p className="wrap-break-word font-medium">
                    {report.expert.specialization}
                  </p>
                  <p className="flex items-start gap-1.5">
                    <Building2
                      size={13}
                      className="mt-0.5 shrink-0 text-[#795D44]"
                      aria-hidden="true"
                    />
                    <span className="min-w-0 wrap-break-word">
                      {report.expert.affiliation}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Expert Findings, Recommended Action & Follow-Up */}
          {hasExpertNotes && assessment ? (
            <div
              className={`divide-y divide-[#CEBCA9] ${
                report.expert ? "border-t border-[#CEBCA9]" : ""
              }`}
            >
              {/* Findings */}
              {assessment.findings && (
                <div className="px-3.5 py-2.5 sm:px-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#795D44]">
                      Pagsusuri ng Eksperto
                    </span>
                    {findingsTimestamp && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#795D44]">
                        <Clock size={11} className="shrink-0" />
                        <span>{formatReportTimestamp(findingsTimestamp)}</span>
                      </span>
                    )}
                  </div>

                  <ExpertFindings findings={assessment.findings} />
                </div>
              )}

              {/* Recommended Action */}
              {assessment.recommendedAction && (
                <div className="px-3.5 py-2.5 sm:px-4">
                  <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#795D44]">
                    Rekomendadong Aksyon
                  </span>
                  <p className="mt-1.5 whitespace-pre-wrap wrap-break-word border-l-[2.5px] border-[#C98A4B] pl-2.5 text-[13px] font-semibold leading-[1.6] text-[#403329]">
                    {assessment.recommendedAction}
                  </p>
                </div>
              )}

              {/* Follow-Up / Revisit */}
              {(assessment.revisitDate ||
                assessment.revisitStatus ||
                assessment.revisitNote) && (
                <div className="px-3.5 py-2.5 sm:px-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#795D44]">
                      Pagsubaybay sa Sakahan
                    </span>

                    {assessment.revisitStatus && (
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                          assessment.revisitStatus === "Follow-Up Completed"
                            ? "bg-[#4F7040] text-[#FFF9F0]"
                            : "border border-[#B49A80] bg-white text-[#594A3C]"
                        }`}
                      >
                        {assessment.revisitStatus === "Follow-Up Completed" && (
                          <Check
                            size={12}
                            className="mr-1 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        {assessment.revisitStatus === "Follow-Up Completed"
                          ? "Tapos na ang Follow-Up"
                          : assessment.revisitStatus}
                      </span>
                    )}
                  </div>

                  {assessment.revisitDate && (
                    <div className="mt-1.5 flex items-center gap-2 text-[#403329]">
                      <CalendarClock
                        size={18}
                        strokeWidth={2.2}
                        className="shrink-0 text-[#995344]"
                      />
                      <span className="text-[13px] font-bold">
                        {formatReportDate(assessment.revisitDate)}
                      </span>
                    </div>
                  )}

                  {assessment.revisitNote && (
                    <p className="mt-1 whitespace-pre-wrap wrap-break-word text-[12.5px] leading-[1.55] text-[#594A3C]">
                      {assessment.revisitNote}
                    </p>
                  )}

                  {assessment.revisitCompletedAt && (
                    <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#795D44]">
                      <Clock size={11} className="shrink-0" />
                      <span>
                        {formatReportTimestamp(assessment.revisitCompletedAt)}
                      </span>
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            report.expert && (
              <div className="border-t border-[#CEBCA9] px-3.5 py-2.5 sm:px-4">
                <p className="text-[12px] text-[#6E5641]">
                  Wala pang inilagay na tala o rekomendasyon ang eksperto.
                </p>
              </div>
            )
          )}
        </section>
      )}

      {/* ====================================== */}
      {/* 4. FARMER'S ORIGINAL SUBMITTED REPORT  */}
      {/* ====================================== */}

      <section className="overflow-hidden rounded-[12px] border border-[#796078] bg-white">
        <button
          type="button"
          aria-expanded={showSubmittedDetails}
          onClick={() => setShowSubmittedDetails((current) => !current)}
          className="flex min-h-10.5 w-full cursor-pointer items-center justify-between gap-2 bg-[#493D50] px-3.5 py-2.5 text-left text-white transition-colors hover:bg-[#3A3040] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-white sm:px-4"
          style={{ border: "none", boxShadow: "none" }}
        >
          <span className="flex min-w-0 items-center gap-2">
            <ClipboardList
              size={17}
              strokeWidth={2}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="text-[13px] font-bold leading-snug text-white">
              Iyong Ipinasang Detalye
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-semibold text-white">
            <span>{showSubmittedDetails ? "Itago" : "Tingnan"}</span>
            <ChevronDown
              size={15}
              strokeWidth={2.2}
              aria-hidden="true"
              className={`shrink-0 transition-transform duration-200 ${showSubmittedDetails ? "rotate-180" : ""}`}
            />
          </span>
        </button>

        {showSubmittedDetails && (
          <div className="space-y-3.5 border-t border-[#EEE5DC] px-3.5 pb-3.5 pt-3 sm:px-4">
            <p className="whitespace-pre-wrap wrap-break-word text-[12.5px] leading-[1.65] text-[#493548]">
              {report.description || "Walang inilagay na detalye."}
            </p>

            <div className="h-px w-full bg-[#EEE5DC]" />

            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
              <div className="min-w-0">
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#6E5641]">
                  Kailangan
                </p>

                <div className="flex items-center gap-2">
                  <ReportIllustration
                    name={
                      assistanceIllustrations[report.assistance] ??
                      "information"
                    }
                    className="h-6 w-6 shrink-0"
                  />

                  <p className="min-w-0 wrap-break-word text-[12px] font-semibold leading-snug text-[#493548]">
                    {report.assistance || "Walang nakasaad"}
                  </p>
                </div>
              </div>

              <div className="min-w-0">
                <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#6E5641]">
                  Lokasyon
                </p>

                <div className="flex items-center gap-2">
                  <ReportIllustration
                    name="location"
                    className="h-6 w-6 shrink-0"
                  />

                  <p className="min-w-0 wrap-break-word text-[12px] font-semibold leading-snug text-[#493548]">
                    {report.location || "Walang nakasaad"}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[10.5px] font-semibold uppercase tracking-wide text-[#6E5641]">
                Mga Inilakip na Larawan
              </h4>

              {report.photoUrls.length > 0 ? (
                <div className="grid max-w-75 grid-cols-3 gap-2">
                  {report.photoUrls.map((photoUrl, index) => (
                    <a
                      key={`${photoUrl}-${index}`}
                      href={photoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Tingnan ang larawan ${index + 1}`}
                      className="
                        group block
                        overflow-hidden
                        rounded-lg
                        border border-[#D7C7B7]
                        bg-white p-1
                        transition-all duration-200
                        hover:border-[#C38E73]
                        hover:shadow-sm
                        focus-visible:outline-2
                        focus-visible:outline-[#C38E73]
                      "
                    >
                      <div className="aspect-square overflow-hidden rounded-[5px] bg-[#F5EEE6]">
                        <img
                          src={photoUrl}
                          alt={`Inilakip na larawan ${index + 1}`}
                          loading="lazy"
                          className="
                            block h-full w-full
                            object-cover
                            transition-transform
                            duration-300
                            group-hover:scale-105
                          "
                        />
                      </div>
                    </a>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <ReportPhotoIcon />

                  <p className="text-[12px] leading-relaxed text-[#6E5641]">
                    Walang inilakip na larawan.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

// REPORT PROGRESS TIMELINE

function ReportTimeline({ report }: { report: FarmerReportItem }) {
  const isRejected = report.rawStatus.toLowerCase() === "rejected";
  const stage = report.stage;
  const stages = getProgressStages();

  const submittedTimestamp = formatReportTimestamp(report.date);
  const assignedTimestamp = formatReportTimestamp(
    report.expertAssessment?.assignedAt,
  );
  const findingsTimestamp = formatReportTimestamp(
    report.expertAssessment?.findingsAt ?? report.expertAssessment?.assessedAt,
  );
  const updatedTimestamp = formatReportTimestamp(report.updatedAt);

  function getStepTimestamp(
    stepNumber: number,
    reached: boolean,
  ): string | null {
    if (!reached) return null;
    if (stepNumber === 1 && submittedTimestamp) return submittedTimestamp;
    if (stepNumber === 2 && assignedTimestamp) return assignedTimestamp;
    if (stepNumber === 4 && findingsTimestamp) return findingsTimestamp;
    if (stepNumber === 5 && stage === 5 && updatedTimestamp) {
      return updatedTimestamp;
    }
    return null;
  }

  return (
    <div
      className="
        bg-[#F6F3EF]
        px-3.5 pb-4 pt-0
        sm:px-5
      "
    >
      <section className="rounded-[12px] border border-[#D8CEC6] bg-white p-3.5 sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-extrabold text-[#493548]">
            Progreso ng Ulat
          </h3>

          {!isRejected && (
            <span className="text-[12px] font-bold tabular-nums text-[#4F7040]">
              {stage}/5 ({Math.round((stage / 5) * 100)}%)
            </span>
          )}
        </div>

        {isRejected ? (
          <div className="rounded-[10px] border border-[#DFC4BC] bg-[#FBF2EF] p-3.5">
            <p className="text-[13px] font-bold text-[#995344]">
              Hindi naipagpatuloy ang ulat na ito
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-[#5C4938]">
              {report.rejectionReason ||
                "Isinara ng Tanggapan ng Pagsasaka (OCVAS) ang ulat na ito matapos ang paunang pagsusuri."}
            </p>
          </div>
        ) : (
          <>
            <div className="mb-5 flex gap-1">
              {stages.map((item, index) => (
                <span
                  key={item.title}
                  className={`h-1.5 flex-1 rounded-full ${
                    index < stage ? "bg-[#4F7040]" : "bg-[#DFD4C7]"
                  }`}
                />
              ))}
            </div>

            <ol className="space-y-0">
              {stages.map((item, index) => {
                const number = index + 1;
                const reached = number <= stage;
                const current = number === stage && stage < 5;
                const isInspectionStep = number === 3 && current;
                const stepTimestamp = getStepTimestamp(number, reached);

                return (
                  <li
                    key={item.title}
                    aria-current={current ? "step" : undefined}
                    className="flex items-stretch gap-2.5 sm:gap-3"
                  >
                    <div className="flex w-7 shrink-0 flex-col items-center">
                      <div
                        className={`
                          flex h-7 w-7 shrink-0
                          items-center justify-center
                          rounded-full border
                          text-[11px] font-bold
                          ${
                            reached
                              ? current
                                ? "border-[#4F7040] bg-[#4F7040] text-[#FFF9F0] ring-[3px] ring-[#DCE8D0]"
                                : "border-[#4F7040] bg-[#4F7040] text-[#FFF9F0]"
                              : "border-[#C5B3A2] bg-[#F4EDE5] text-[#837468]"
                          }
                        `}
                      >
                        {reached ? (
                          <Check size={14} strokeWidth={2.5} />
                        ) : (
                          number
                        )}
                      </div>

                      {index < stages.length - 1 && (
                        <span
                          className={`min-h-6.25 w-0.5 flex-1 ${
                            number < stage ? "bg-[#4F7040]" : "bg-[#D8CBBE]"
                          }`}
                        />
                      )}
                    </div>

                    <div
                      className={`min-w-0 flex-1 pt-0.5 ${
                        index === stages.length - 1 ? "pb-1" : "pb-5"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p
                          className={`text-[13px] font-bold leading-snug ${
                            reached ? "text-[#493548]" : "text-[#837468]"
                          }`}
                        >
                          {item.title}
                        </p>

                        {current && (
                          <span className="rounded-full bg-[#E5EDDA] px-2 py-0.5 text-[10px] font-bold text-[#354E2A]">
                            {isInspectionStep ? "Isinasagawa" : "Kasalukuyan"}
                          </span>
                        )}
                      </div>

                      {stepTimestamp && (
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-[#4F7040]">
                          <Clock size={11} className="shrink-0" />
                          <span>{stepTimestamp}</span>
                        </p>
                      )}

                      {reached ? (
                        <p className="mt-1 text-[12px] leading-relaxed text-[#5C4938]">
                          {isInspectionStep
                            ? "Kasalukuyang sinusuri nang personal ng field specialist ang kondisyon ng mga pananim sa bukid."
                            : item.description}
                        </p>
                      ) : (
                        <p className="mt-1 text-[11px] text-[#837468]">
                          Hindi pa nasisimulan
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
// REPORT DETAILS POP-UP

function ReportModal({
  report,
  onClose,
}: {
  report: FarmerReportItem;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reportStatus = getReportStatus(report);

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const submittedTimestamp = formatReportTimestamp(report.date);
  const updatedTimestamp = formatReportTimestamp(report.updatedAt);
  const showUpdatedTimestamp =
    Boolean(updatedTimestamp) && updatedTimestamp !== submittedTimestamp;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="report-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="
        fixed inset-0 m-auto
        w-[calc(100%-16px)]
        max-w-135
        overflow-hidden
        rounded-[16px]
        border border-[#D7C7B7]
        bg-[#FFFDF8] p-0
        text-[#493548]
        shadow-[0_20px_80px_rgba(62,43,32,0.25)]
        backdrop:bg-[#30251F]/50
        backdrop:backdrop-blur-[2px]
        sm:w-[calc(100%-24px)]
      "
    >
      <div className="flex flex-col" style={{ maxHeight: "92dvh" }}>
        {/* FIXED MODAL HEADER */}

        <header
          className="
            shrink-0
            border-b border-[#D8CBBE]
            px-3.5 pb-3 pt-3
            sm:px-5 sm:pb-3.5 sm:pt-3.5
        "
          style={{
            background:
              "linear-gradient(115deg, #FFF8EE 0%, #FCEBD7 55%, #F6DFC3 100%)",
          }}
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="min-w-0">
              <h2
                id="report-modal-title"
                className="
                  text-[16px] font-extrabold
                  leading-tight text-[#493548]
                  sm:text-[18px]
              "
              >
                Detalye ng Ulat
              </h2>

              {report.referenceNo && (
                <p className="mt-0.5 truncate text-[11px] font-semibold tracking-wide text-[#5C4938]">
                  Ref: {report.referenceNo}
                </p>
              )}
            </div>

            <button
              type="button"
              aria-label="Isara ang ulat"
              onClick={onClose}
              className="
                flex h-8 w-8 shrink-0
                cursor-pointer items-center
                justify-center rounded-full
                border border-[#C5B3A2]
                bg-white
                text-[#493548]
                transition-all duration-200
                hover:bg-[#F4EDE5]
                active:scale-95
            "
              style={{
                padding: 0,
                boxShadow: "none",
              }}
            >
              <X size={16} strokeWidth={2.2} />
            </button>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className="
                inline-flex items-center
                gap-1.5 rounded-full
                px-2.5 py-0.5
                text-[11px] font-bold
                text-[#FFF9F0]
                [&>svg]:h-4 [&>svg]:w-4
            "
              style={{
                backgroundColor: getStatusHeaderColor(report),
              }}
            >
              <ReportStatusIcon status={reportStatus} />

              {getStatusBadgeLabel(report)}
            </span>

            {submittedTimestamp && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C4938]">
                <Clock size={11} className="shrink-0" />
                <span>{submittedTimestamp}</span>
              </span>
            )}
          </div>
        </header>

        {/* SCROLLABLE REPORT CONTENT */}

        <div
          className="
            min-h-0 flex-1
            overflow-y-auto
            overscroll-contain
            bg-[#F6F3EF]
          "
        >
          {/* Report category, crops and timestamps */}

          <section className="bg-white px-3.5 py-3.5 sm:px-5">
            <h3
              className="
                wrap-break-word
                text-[15px] font-extrabold
                leading-snug
                text-[#493548]
                sm:text-[17px]
              "
            >
              {report.title}
            </h3>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {report.crops.map((crop) => (
                <span
                  key={crop}
                  className="
                    rounded-full
                    border border-[#B5A591]
                    bg-transparent
                    px-2.5 py-0.5
                    text-[11px] font-semibold
                    text-[#5C4938]
                  "
                >
                  {crop}
                </span>
              ))}
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#6E5641]">
              {submittedTimestamp && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={12} className="shrink-0 text-[#795D44]" />
                  <span>{submittedTimestamp}</span>
                </span>
              )}
              {showUpdatedTimestamp && (
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw size={11} className="shrink-0 text-[#795D44]" />
                  <span>{updatedTimestamp}</span>
                </span>
              )}
            </div>
          </section>

          {/* Action-first next steps, expert info, and original details */}

          <ReportDetails report={report} />

          {/* Five-step progress timeline */}

          <ReportTimeline report={report} />
        </div>
      </div>
    </dialog>
  );
}

// REPORT CARD STATUS COLORS

const cardStatusColors: Record<ReportStatus, string> = {
  submitted: "#995344",
  reviewing: "#916A2B",
  resolved: "#4F7040",
  rejected: "#795D44",
};

// COLORED STATUS ILLUSTRATIONS

function ReportStatusIcon({ status }: { status: ReportStatus }) {
  if (status === "rejected") {
    return (
      <svg
        viewBox="0 0 32 32"
        className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
        aria-hidden="true"
        fill="none"
      >
        <circle cx="16" cy="16" r="11" fill="#5A524D" />
        <circle
          cx="16"
          cy="16"
          r="9"
          fill="#6C635D"
          stroke="#CFC7C1"
          strokeWidth="1.2"
        />
        <path
          d="M12.5 12.5L19.5 19.5M19.5 12.5L12.5 19.5"
          stroke="#FFF9F0"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (status === "resolved") {
    return (
      <svg
        viewBox="0 0 32 32"
        className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
        aria-hidden="true"
        fill="none"
      >
        <circle cx="16" cy="16" r="11" fill="#466832" />
        <circle
          cx="16"
          cy="16"
          r="9"
          fill="#6E994B"
          stroke="#B3D192"
          strokeWidth="1.2"
        />
        <path
          d="M11.5 16.3L14.6 19.3L20.8 13"
          stroke="#FFF9F0"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (status === "reviewing") {
    return (
      <svg
        viewBox="0 0 32 32"
        className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
        aria-hidden="true"
        fill="none"
      >
        <rect x="6" y="5" width="16" height="21" rx="2.5" fill="#C9A882" />
        <rect x="8.5" y="7.5" width="11" height="16" rx="1.5" fill="#FFF9F0" />
        <rect x="11" y="3.5" width="6" height="4.5" rx="1.5" fill="#8C6D4E" />
        <path
          d="M11 12H17M11 15.5H15.5"
          stroke="#A68B6E"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle
          cx="22"
          cy="21"
          r="5"
          fill="#F4DEC2"
          stroke="#6F5135"
          strokeWidth="2"
        />
        <path
          d="M25.6 24.6L28.5 27.5"
          stroke="#6F5135"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 32 32"
      className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
      aria-hidden="true"
      fill="none"
    >
      <rect x="6" y="5" width="16" height="21" rx="2.5" fill="#C9A882" />
      <rect x="8.5" y="7.5" width="11" height="16" rx="1.5" fill="#FFF9F0" />
      <rect x="11" y="3.5" width="6" height="4.5" rx="1.5" fill="#8C6D4E" />
      <path
        d="M11 12H17M11 15.5H17M11 19H14.5"
        stroke="#A68B6E"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle
        cx="22.5"
        cy="22"
        r="5.5"
        fill="#4A90D9"
        stroke="#FFF9F0"
        strokeWidth="1.2"
      />
      <path d="M19.8 22L25 19.6L23.2 24.8L22.1 22.8L19.8 22Z" fill="#FFF9F0" />
    </svg>
  );
}

// INDIVIDUAL REPORT CARD

function ReportCard({
  report,
  onOpen,
}: {
  report: FarmerReportItem;
  onOpen: () => void;
}) {
  const reportStatus = getReportStatus(report);
  const showRevisitCallout = hasActiveRevisit(report);
  const revisitDateLabel = formatReportDate(
    report.expertAssessment?.revisitDate,
  );
  const submittedTimestamp = formatReportTimestamp(report.date);

  return (
    <article
      className="
        overflow-hidden
        rounded-[14px]
        border border-[#D8CBBE]
        bg-white
        shadow-[0_4px_14px_rgba(73,53,72,0.10)]
        transition-shadow duration-200
        hover:shadow-[0_6px_18px_rgba(73,53,72,0.15)]
      "
    >
      {/* COLORED STATUS HEADER */}

      <div
        className="
          flex flex-wrap items-center justify-between gap-x-2 gap-y-1
          px-3 py-2
          sm:px-4
        "
        style={{
          backgroundColor: getStatusHeaderColor(report),
        }}
      >
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <ReportStatusIcon status={reportStatus} />

          <span
            className="
              truncate text-[11px] font-bold
              tracking-[0.01em]
              text-[#FFF9F0]
              sm:text-[13px]
            "
          >
            {getStatusBadgeLabel(report)}
          </span>
        </div>

        {report.referenceNo && (
          <span className="shrink-0 text-[10px] font-semibold tracking-wider text-[#FFF9F0]/95 sm:text-[11px]">
            {report.referenceNo}
          </span>
        )}
      </div>

      {/* UPCOMING REVISIT / FOLLOW-UP BANNER */}

      {showRevisitCallout && revisitDateLabel && (
        <div className="flex items-center gap-2 border-b border-[#CFE0BE] bg-[#EEF5E6] px-3 py-2 text-[#354E2A] sm:px-4">
          <CalendarClock size={15} strokeWidth={2.3} className="shrink-0" />
          <span className="text-[11px] font-bold leading-snug sm:text-[12px]">
            May Nakatakdang Pagbisita: {revisitDateLabel}
          </span>
        </div>
      )}

      {/* CLICKABLE REPORT SUMMARY */}

      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label={`Tingnan ang ulat: ${report.title}`}
        className="
          group flex w-full cursor-pointer
          items-center justify-between
          gap-2.5 p-3.5 text-left
          transition-colors
          focus-visible:outline-2
          focus-visible:outline-inset
          focus-visible:outline-[#796078]
          sm:gap-3 sm:p-4
        "
        style={{
          border: "none",
          borderRadius: 0,
          boxShadow: "none",
          backgroundColor: "transparent",
        }}
      >
        <span className="block min-w-0 flex-1">
          {/* PROBLEM CATEGORY */}

          <span
            className="
              block wrap-break-word
              text-[14px] font-bold
              leading-snug
              text-[#493548]
              sm:text-[16px]
            "
          >
            {report.title}
          </span>

          {/* BRIEF DESCRIPTION */}

          {report.description && (
            <span
              className="
                mt-1 line-clamp-2
                wrap-break-word text-[12px]
                leading-relaxed text-[#4F4033]
              "
            >
              {report.description}
            </span>
          )}

          {/* TRANSPARENT CROP PILLS */}

          <span className="mt-2.5 flex flex-wrap gap-1.5">
            {report.crops.map((crop) => (
              <span
                key={crop}
                className="
                  rounded-full
                  border border-[#B5A591]
                  bg-transparent
                  px-2.5 py-0.5
                  text-[11px] font-medium
                  text-[#5C4938]
                  sm:px-3 sm:text-[12px]
                "
              >
                {crop}
              </span>
            ))}
          </span>

          {/* SUBMISSION TIMESTAMP */}

          <span className="mt-2.5 flex items-center gap-1.5 text-[11px] font-medium text-[#6E5641] sm:text-[12px]">
            <Clock size={12} className="shrink-0 text-[#795D44]" />
            <span>{submittedTimestamp}</span>
          </span>
        </span>

        {/* CIRCULAR FIG NAVIGATION ARROW */}

        <span
          className="
            flex h-8 w-8
            shrink-0 items-center justify-center
            rounded-full
            bg-[#493548]
            text-white
            transition-all duration-200
            group-hover:translate-x-0.5
            group-hover:bg-[#675267]
            sm:h-9 sm:w-9
          "
          aria-hidden="true"
        >
          <ChevronRight size={18} strokeWidth={2.2} />
        </span>
      </button>
    </article>
  );
}

// EMPTY STATE ILLUSTRATION

function EmptyReportsIllustration() {
  return (
    <svg
      viewBox="0 0 160 140"
      className="mx-auto h-[112px] w-[128px] sm:h-[125px] sm:w-[143px]"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id="emptyReportBoard" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#E1AC70" />
          <stop offset="1" stopColor="#A76B36" />
        </linearGradient>

        <linearGradient id="emptyReportPaper" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F2E9D9" />
        </linearGradient>

        <linearGradient id="emptyReportMetal" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#A4ADB4" />
          <stop offset="0.45" stopColor="#DCE2E6" />
          <stop offset="1" stopColor="#63717C" />
        </linearGradient>

        <linearGradient id="emptyReportLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#A0D94C" />
          <stop offset="1" stopColor="#34883D" />
        </linearGradient>

        <linearGradient id="emptyReportGlass" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#E0F7FF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#7DC4DF" stopOpacity="0.7" />
        </linearGradient>
      </defs>

      {/* Ground shadow */}
      <ellipse cx="78" cy="130" rx="58" ry="5" fill="#65503C" opacity="0.12" />

      {/* Wooden clipboard */}
      <g transform="rotate(-8 70 65)">
        <rect
          x="27"
          y="13"
          width="85"
          height="112"
          rx="8"
          fill="#966235"
          opacity="0.18"
          transform="translate(3 3)"
        />

        <rect
          x="25"
          y="10"
          width="85"
          height="112"
          rx="8"
          fill="url(#emptyReportBoard)"
          stroke="#A36B38"
          strokeWidth="1.2"
        />

        {/* Paper */}
        <rect
          x="31"
          y="16"
          width="73"
          height="99"
          rx="4"
          fill="url(#emptyReportPaper)"
          stroke="#D8C5AC"
        />

        {/* Metallic clipboard clip */}
        <rect
          x="48"
          y="8"
          width="38"
          height="18"
          rx="5"
          fill="url(#emptyReportMetal)"
          stroke="#78848B"
        />

        <path
          d="M57 8V5Q67 -2 77 5V8"
          stroke="#77848C"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Empty report checklist */}
        {[41, 61, 81].map((y) => (
          <g key={y}>
            <rect
              x="42"
              y={y - 5}
              width="10"
              height="10"
              rx="2"
              stroke="#91A68C"
              strokeWidth="1.6"
            />

            <path
              d={`M59 ${y}H93 M59 ${y + 6}H82`}
              stroke="#B7B9B5"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        ))}

        <path
          d="M42 101H88"
          stroke="#D6C9B7"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>

      {/* Plant stem */}
      <path
        d="M28 124Q25 103 24 83"
        stroke="#407D32"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Left leaf */}
      <path
        d="M26 109Q3 109 4 89Q26 90 26 109Z"
        fill="url(#emptyReportLeaf)"
        stroke="#4C9238"
        strokeWidth="1"
      />

      {/* Right leaf */}
      <path
        d="M25 96Q23 74 44 70Q47 91 25 96Z"
        fill="url(#emptyReportLeaf)"
        stroke="#4C9238"
        strokeWidth="1"
      />

      {/* Leaf veins */}
      <path
        d="M8 93L26 109M25 96L41 75"
        stroke="#C9E6A0"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Magnifying glass */}
      <g transform="rotate(-38 117 97)">
        {/* Handle */}
        <rect
          x="111"
          y="103"
          width="12"
          height="32"
          rx="5"
          fill="#493D50"
          stroke="#302637"
        />

        <rect
          x="112"
          y="104"
          width="10"
          height="7"
          rx="2"
          fill="url(#emptyReportMetal)"
        />

        {/* Outer frame */}
        <circle cx="117" cy="82" r="25" fill="#493D50" />

        {/* Glass lens */}
        <circle
          cx="117"
          cy="82"
          r="20"
          fill="url(#emptyReportGlass)"
          stroke="#A7DAED"
          strokeWidth="1.5"
        />

        {/* Glass reflection */}
        <path
          d="M103 81Q103 69 115 67"
          stroke="#FFFFFF"
          opacity="0.85"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Empty results symbol */}
        <path
          d="M109 82H125"
          stroke="#578BA1"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

// MAIN PAGE

export default function FarmerReportListPage() {
  const navigate = useNavigate();

  const [reports, setReports] = useState<FarmerReportItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [filter, setFilter] = useState<ReportFilter>("all");
  const [expandedReport, setExpandedReport] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;

    async function loadReports(silent = false) {
      if (!silent) {
        setLoading(true);
        setLoadError(null);
      }

      const { data, error } = await getFarmerReports();

      if (cancelled) return;

      if (error) {
        if (!silent) setLoadError(error);
      } else {
        setReports(data);
        setLoadError(null);
      }

      if (!silent) setLoading(false);
    }

    function scheduleSilentRefresh() {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        void loadReports(true);
      }, 300);
    }

    void loadReports(false);

    // 1. Supabase Realtime listener for report & expert assessment changes
    const channel = supabase
      .channel("farmer-reports-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "incident_reports" },
        scheduleSilentRefresh,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "report_assessments" },
        scheduleSilentRefresh,
      )
      .subscribe();

    // 2. Refresh silently when returning to the tab/app
    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        scheduleSilentRefresh();
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      if (debounceTimer) clearTimeout(debounceTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      void supabase.removeChannel(channel);
    };
  }, [reloadKey]);

  const selectedReport = reports.find((report) => report.id === expandedReport);

  const submittedCount = reports.filter(
    (report) => getReportStatus(report) === "submitted",
  ).length;

  const reviewingCount = reports.filter(
    (report) => getReportStatus(report) === "reviewing",
  ).length;

  const resolvedCount = reports.filter(
    (report) => getReportStatus(report) === "resolved",
  ).length;

  const filters: {
    value: ReportFilter;
    label: string;
    count: number;
    color: string;
  }[] = [
    {
      value: "all",
      label: "Lahat",
      count: reports.length,
      color: "#493D50",
    },
    {
      value: "submitted",
      label: "Naisumite",
      count: submittedCount,
      color: cardStatusColors.submitted,
    },
    {
      value: "reviewing",
      label: "Sinusuri",
      count: reviewingCount,
      color: "#896128",
    },
    {
      value: "resolved",
      label: "Nalutas",
      count: resolvedCount,
      color: "#42613A",
    },
  ];

  const filteredReports = reports
    .filter((report) => filter === "all" || getReportStatus(report) === filter)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  function changeFilter(value: ReportFilter) {
    setFilter(value);
    setExpandedReport(null);
  }

  if (loading) {
    return <AlistoLoadingScreen message="Kinukuha ang iyong mga ulat..." />;
  }

  return (
    <div
      className="
        relative isolate min-h-screen
        overflow-x-clip
        bg-[#FFFDF8]
        text-alisto-primary
      "
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          inset-x-0 top-0 -z-10 h-212.5
        "
        style={{
          background:
            "radial-gradient(ellipse 85% 650px at 0% 0%, rgba(255,209,139,0.78) 0%, rgba(255,226,173,0.55) 28%, rgba(255,240,212,0.28) 58%, transparent 100%)",
        }}
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          inset-x-0 bottom-0 -z-10 h-212.5
        "
        style={{
          background:
            "radial-gradient(ellipse 95% 80% at 100% 100%, rgba(255,209,139,0.68) 0%, rgba(255,228,183,0.46) 28%, rgba(255,241,216,0.24) 55%, transparent 100%)",
        }}
      />

      <div className="relative z-20">
        <FarmerNavigation />
      </div>

      <main
        className="
          relative z-10 mx-auto w-full
          max-w-140
          px-3.5 pb-32 pt-6
          sm:px-6 sm:pt-10
          lg:pb-16
        "
      >
        <ReportsHeader />

        <div className="mt-4">
          <button
            type="button"
            onClick={() => navigate("/farmer/report")}
            className="
              group flex min-h-11.5 w-full
              cursor-pointer items-center
              justify-center gap-2
              rounded-[13px]
              border border-[#3A3040]
              bg-[#493D50]
              px-4 py-2.5
              text-[13px] font-bold text-white
              shadow-[0_4px_12px_rgba(73,61,80,0.18)]
              transition-all duration-200
              hover:bg-[#3A3040]
              active:scale-[0.99]
              sm:min-h-12 sm:px-5 sm:py-3 sm:text-[14px]
            "
          >
            <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
            <span>Magpasa ng Bagong Ulat</span>
          </button>
        </div>

        <section
          aria-label="Salain ang mga ulat"
          className="
            mt-4 rounded-[13px]
            border border-[#D8CEC6]
            bg-[#EDE7E2]
            p-1.5
          "
        >
          <div className="grid grid-cols-4 gap-1">
            {filters.map((item) => {
              const selected = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => changeFilter(item.value)}
                  className={`
                    flex min-w-0 cursor-pointer
                    flex-col items-center
                    justify-center gap-1
                    rounded-[9px]
                    transition-all duration-200
                    ${selected ? "shadow-[0_2px_8px_rgba(73,61,80,0.07)]" : ""}
                  `}
                  style={{
                    backgroundColor: selected ? "#FFFFFF" : "transparent",
                    padding: "9px 2px",
                    color: item.color,
                    border: "none",
                  }}
                >
                  <span
                    className="font-extrabold tabular-nums"
                    style={{
                      fontSize: "20px",
                      lineHeight: "24px",
                    }}
                  >
                    {item.count}
                  </span>

                  <span
                    className="max-w-full truncate px-0.5"
                    style={{
                      fontSize: "10.5px",
                      fontWeight: selected ? 700 : 600,
                      lineHeight: "14px",
                    }}
                  >
                    {item.label}
                  </span>

                  <span
                    className="mt-0.5 h-0.75 w-4 rounded-full sm:w-5"
                    style={{
                      backgroundColor: selected ? item.color : "transparent",
                    }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-extrabold text-[#493548]">
              Mga Ulat
            </h2>

            <span className="text-[12px] font-medium text-[#6E5641]">
              Pinakabago
            </span>
          </div>

          {loadError ? (
            <div
              className="
                rounded-[14px]
                border border-[#DFC4BC]
                bg-[#FBF2EF]
                px-4 py-6 text-center sm:px-5
              "
            >
              <p className="text-[13px] font-bold text-[#995344]">
                {loadError}
              </p>
              <button
                type="button"
                onClick={() => setReloadKey((k) => k + 1)}
                className="
                  mt-3 inline-flex cursor-pointer items-center gap-1.5
                  rounded-full bg-[#995344] px-4 py-2
                  text-[12px] font-bold text-white
                  transition-colors hover:bg-[#7F4235]
                "
              >
                <RefreshCw size={14} />
                Subukan Muli
              </button>
            </div>
          ) : filteredReports.length > 0 ? (
            <div className="space-y-3">
              {filteredReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onOpen={() => setExpandedReport(report.id)}
                />
              ))}
            </div>
          ) : (
            <div
              className="
                rounded-[14px]
                border border-[#D7C7B7]
                bg-white
                px-4 py-8 text-center
                shadow-[0_4px_14px_rgba(100,73,51,0.08)]
                sm:px-5
              "
            >
              <EmptyReportsIllustration />

              <h3 className="mt-3 text-[15px] font-extrabold text-[#493548]">
                Wala pang ulat dito
              </h3>

              <p className="mx-auto mt-2 max-w-62.5 text-[12px] leading-relaxed text-[#5C4938]">
                {filter === "all"
                  ? "Dito makikita ang iyong mga ulat at ang kanilang progreso."
                  : "Walang ulat na may ganitong kalagayan."}
              </p>
            </div>
          )}
        </section>
      </main>

      {selectedReport && (
        <ReportModal
          key={selectedReport.id}
          report={selectedReport}
          onClose={() => setExpandedReport(null)}
        />
      )}
    </div>
  );
}
