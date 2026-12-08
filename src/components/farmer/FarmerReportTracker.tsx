import { useId } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  Check,
  Clock,
  XCircle,
} from "lucide-react";
import DashboardIllustration from "./DashboardIllustration";

export type TrackerReportStatus =
  | "submitted"
  | "pending"
  | "reviewing"
  | "under_review"
  | "needs_info"
  | "verified"
  | "resolved"
  | "rejected";

type LatestReport = {
  title: string;
  status: TrackerReportStatus | string;
  referenceNo?: string;
  description?: string;
  date?: string;
  updatedAt?: string | null;
  revisitDate?: string | null;
};

type FarmerReportTrackerProps = {
  totalReports?: number;
  latestReport?: LatestReport | null;
};

const steps = [
  { label: "Naisumite", key: "submitted" },
  { label: "Sinusuri", key: "reviewing" },
  { label: "Nalutas", key: "resolved" },
] as const;

/* =========================================
   REPORT STATUS
========================================= */

function normalizeStatus(
  rawStatus?: string | null,
): "submitted" | "reviewing" | "needs_info" | "resolved" | "rejected" {
  const s = (rawStatus ?? "submitted").toLowerCase();

  if (s === "rejected") return "rejected";
  if (s === "needs_info") return "needs_info";

  if (s === "verified" || s === "resolved") return "resolved";

  if (s === "under_review" || s === "reviewing") return "reviewing";

  return "submitted";
}

function getStepNumber(
  normalized: ReturnType<typeof normalizeStatus>,
): 1 | 2 | 3 | 0 {
  if (normalized === "rejected") return 0;
  if (normalized === "resolved") return 3;

  if (normalized === "reviewing" || normalized === "needs_info") return 2;

  return 1;
}

function getStatusMessage(
  normalized: ReturnType<typeof normalizeStatus>,
): string {
  switch (normalized) {
    case "rejected":
      return "Hindi tinanggap o naisara ang ulat na ito.";

    case "needs_info":
      return "Isinasagawa na ang on-site inspection sa iyong sakahan.";

    case "reviewing":
      return "Sinusuri na ng OCVAS ang iyong ulat.";

    case "resolved":
      return "Nakumpleto na ang iyong ulat.";

    default:
      return "Natanggap na ang iyong ulat.";
  }
}

/* =========================================
   DATE FORMATTING
========================================= */

function formatTrackerDate(date?: string | null) {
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

function formatTrackerTimestamp(date?: string | null) {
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

/* =========================================
   COLORED REPORT ILLUSTRATION

   Transparent background
========================================= */

function ReportIcon() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 64 76"
      className="h-12 w-11 shrink-0 sm:h-14 sm:w-12"
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient
          id={`${id}-board`}
          x1="6"
          y1="8"
          x2="51"
          y2="70"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#F1C58D" />
          <stop offset=".45" stopColor="#C99A62" />
          <stop offset="1" stopColor="#98663C" />
        </linearGradient>

        <linearGradient
          id={`${id}-paper`}
          x1="11"
          y1="14"
          x2="46"
          y2="63"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F3E8D0" />
        </linearGradient>

        <linearGradient
          id={`${id}-clip`}
          x1="20"
          y1="3"
          x2="39"
          y2="17"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#B7A0B9" />
          <stop offset="1" stopColor="#66506A" />
        </linearGradient>

        <linearGradient
          id={`${id}-leaf`}
          x1="32"
          y1="30"
          x2="63"
          y2="61"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#C8EE73" />
          <stop offset=".45" stopColor="#82C344" />
          <stop offset="1" stopColor="#32843A" />
        </linearGradient>
      </defs>

      {/* Clipboard */}

      <rect
        x="6"
        y="8"
        width="45"
        height="62"
        rx="6"
        fill={`url(#${id}-board)`}
        stroke="#A0774D"
        strokeWidth="1.2"
      />

      <path
        d="M9 17V60Q9 66 15 66"
        stroke="#F6D7AA"
        strokeWidth="1.3"
        strokeLinecap="round"
      />

      {/* Paper */}

      <rect
        x="11"
        y="14"
        width="35"
        height="49"
        rx="2"
        fill={`url(#${id}-paper)`}
        stroke="#D9CCB5"
      />

      {/* Metal clip */}

      <rect
        x="20"
        y="3"
        width="19"
        height="14"
        rx="4"
        fill={`url(#${id}-clip)`}
        stroke="#796078"
      />

      <rect x="24" y="5" width="11" height="3" rx="1" fill="#D6C5D8" />

      {/* Report checklist */}

      {[26, 39, 52].map((y) => (
        <g key={y}>
          <circle
            cx="19"
            cy={y}
            r="4.5"
            fill="#81B94E"
            stroke="#639A38"
            strokeWidth=".7"
          />

          <path
            d={`M16.5 ${y}l2 2 3 -4`}
            stroke="white"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <path
            d={`M28 ${y}H40`}
            stroke="#AAA08D"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Agricultural detail */}

      <path
        d="M48 72V39"
        stroke="#418336"
        strokeWidth="3"
        strokeLinecap="round"
      />

      <path
        d="M48 61Q31 61 32 46Q48 45 48 61Z"
        fill={`url(#${id}-leaf)`}
        stroke="#619C38"
      />

      <path
        d="M48 50Q46 34 62 30Q63 46 48 50Z"
        fill={`url(#${id}-leaf)`}
        stroke="#368332"
      />

      <path
        d="M34 48L48 61M48 50L60 32"
        stroke="#D7F0A5"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* =========================================
   FARMER REPORT TRACKER
========================================= */

export default function FarmerReportTracker({
  totalReports = 0,
  latestReport = null,
}: FarmerReportTrackerProps) {
  const navigate = useNavigate();

  const normalizedStatus = latestReport
    ? normalizeStatus(latestReport.status)
    : null;

  const currentStep = normalizedStatus ? getStepNumber(normalizedStatus) : 0;

  const isRejected = normalizedStatus === "rejected";
  const isNeedsInfo = normalizedStatus === "needs_info";
  const isResolved = normalizedStatus === "resolved";

  const displayTimestampSource =
    latestReport?.updatedAt &&
    latestReport?.date &&
    new Date(latestReport.updatedAt).getTime() >
      new Date(latestReport.date).getTime()
      ? latestReport.updatedAt
      : latestReport?.date;

  const formattedTimestamp = formatTrackerTimestamp(displayTimestampSource);

  const formattedRevisitDate = !isRejected
    ? formatTrackerDate(latestReport?.revisitDate)
    : "";

  return (
    <section
      aria-labelledby="report-tracker-title"
      className="
        flex min-w-0 flex-col
        rounded-[16px]
        border border-[#D6C8B9]
        bg-white
        p-3.5 sm:p-5
      "
    >
      {/* HEADING */}

      <div className="flex items-center justify-between gap-2">
        <h2
          id="report-tracker-title"
          className="
            font-display
            text-[20px] font-extrabold
            leading-tight tracking-tight
            text-alisto-primary
            sm:text-[23px]
          "
        >
          Aking mga Ulat
        </h2>

        <span
          className="
            shrink-0 text-[12px]
            font-semibold tabular-nums
            text-alisto-earth
            sm:text-[13px]
          "
        >
          {totalReports} ulat
        </span>
      </div>

      {/* LATEST REPORT */}

      {latestReport && normalizedStatus ? (
        <div className="mt-3 min-w-0">
          {/* SCHEDULED VISIT */}

          {formattedRevisitDate && (
            <div
              className="
                mb-3 flex items-center gap-2
                rounded-[8px]
                border border-[#9CB58A]
                bg-white
                px-2.5 py-2
                text-[#52743B]
              "
            >
              <CalendarClock
                size={16}
                strokeWidth={2}
                className="shrink-0"
                aria-hidden="true"
              />

              <span className="text-[11px] font-semibold leading-snug sm:text-[12px]">
                May Nakatakdang Pagbisita: {formattedRevisitDate}
              </span>
            </div>
          )}

          {/* REPORT LABEL AND REFERENCE */}

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-alisto-earth">
              Pinakahuling Ulat
            </p>

            {latestReport.referenceNo && (
              <span className="text-[10px] font-medium tracking-wide text-alisto-muted sm:text-[11px]">
                {latestReport.referenceNo}
              </span>
            )}
          </div>

          {/* REPORT INFORMATION */}

          <div className="mt-2.5 flex items-start gap-3">
            <div className="flex shrink-0 items-center justify-center">
              <ReportIcon />
            </div>

            <div className="min-w-0 flex-1">
              <p className="wrap-break-word text-[14px] font-bold leading-snug text-alisto-primary">
                {latestReport.title}
              </p>

              {latestReport.description && (
                <p className="mt-1 line-clamp-2 wrap-break-word text-[12px] leading-relaxed text-alisto-earth">
                  {latestReport.description}
                </p>
              )}

              {formattedTimestamp && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-alisto-muted sm:text-[12px]">
                  <Clock size={12} className="shrink-0" aria-hidden="true" />

                  <span>{formattedTimestamp}</span>
                </p>
              )}
            </div>
          </div>

          {/* DIVIDER */}

          <div className="my-3 h-px bg-[#E9E2DA]" />

          {/* REPORT STATUS MESSAGE */}

          <div
            className={`flex items-center justify-center gap-1.5 text-center text-[12px] font-semibold leading-snug sm:text-[13px] ${
              isRejected
                ? "text-[#7A382E]"
                : isNeedsInfo
                  ? "text-[#8A5A14]"
                  : isResolved
                    ? "text-[#52743B]"
                    : "text-alisto-primary"
            }`}
          >
            {isRejected && (
              <XCircle
                size={15}
                strokeWidth={2}
                className="shrink-0"
                aria-hidden="true"
              />
            )}

            {isNeedsInfo && (
              <AlertCircle
                size={15}
                strokeWidth={2}
                className="shrink-0"
                aria-hidden="true"
              />
            )}

            <span>{getStatusMessage(normalizedStatus)}</span>
          </div>

          {/* REPORT PROGRESS TRACKER */}

          {!isRejected && currentStep > 0 && (
            <div
              className="mt-3"
              role="group"
              aria-label={`Kalagayan ng ulat: ${steps[currentStep - 1].label}`}
            >
              <div className="relative">
                {/* CONNECTING LINES */}

                <div
                  aria-hidden="true"
                  className="
                    absolute left-[16.6667%]
                    right-[16.6667%]
                    top-[13px]
                    flex h-0.5
                  "
                >
                  {[1, 2].map((step) => (
                    <div
                      key={step}
                      className={`h-full flex-1 ${
                        currentStep > step ? "bg-[#83A16B]" : "bg-[#DED5CB]"
                      }`}
                    />
                  ))}
                </div>

                {/* PROGRESS STEPS */}

                <ol className="relative grid grid-cols-3">
                  {steps.map((step, index) => {
                    const stepNumber = index + 1;

                    const completed = stepNumber < currentStep || isResolved;

                    const active = stepNumber === currentStep && !completed;

                    return (
                      <li
                        key={step.key}
                        aria-current={active ? "step" : undefined}
                        className="flex min-w-0 flex-col items-center gap-1.5 text-center"
                      >
                        <span
                          className={`relative z-10 flex h-7 w-7 items-center justify-center rounded-full border ${
                            completed
                              ? "border-[#608447] bg-[#608447] text-white"
                              : active
                                ? "border-alisto-primary bg-alisto-primary text-white ring-[3px] ring-[#E5DAE5]"
                                : "border-[#CFC2B5] bg-white text-alisto-earth"
                          }`}
                        >
                          {completed ? (
                            <Check
                              size={15}
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              className="text-[12px] font-bold"
                              aria-hidden="true"
                            >
                              {stepNumber}
                            </span>
                          )}
                        </span>

                        <span
                          className={`text-[11px] leading-tight sm:text-[12px] ${
                            completed
                              ? "font-semibold text-[#52743B]"
                              : active
                                ? "font-bold text-alisto-primary"
                                : "font-medium text-alisto-earth"
                          }`}
                        >
                          {step.label}
                        </span>

                        <span className="sr-only">
                          {completed
                            ? "Kumpleto na"
                            : active
                              ? "Kasalukuyang isinasagawa"
                              : "Hindi pa nagsisimula"}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* EMPTY STATE */

        <div
          className="
            mt-3 flex min-h-[76px]
            items-center gap-3
            rounded-[10px]
            border border-dashed border-[#E0D6CB]
            px-3 py-3
          "
        >
          <DashboardIllustration
            name="empty-reports"
            className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
          />

          <div className="min-w-0">
            <p className="text-[13px] font-bold text-alisto-primary">
              {totalReports === 0
                ? "Wala ka pang ulat"
                : "Tingnan ang iyong mga ulat"}
            </p>

            <p className="mt-1 text-[12px] leading-snug text-alisto-earth">
              Dito makikita ang iyong mga ulat.
            </p>
          </div>
        </div>
      )}

      {/* VIEW ALL REPORTS BUTTON */}

      <button
        type="button"
        onClick={() => navigate("/farmer/reports")}
        className="
          group mt-4
          flex min-h-[44px] w-full
          cursor-pointer items-center
          justify-center gap-2
          rounded-[10px]
          border border-[#B8A7B6]
          bg-white
          px-3 py-2
          font-sans text-[13px] font-semibold
          text-alisto-primary
          transition-all duration-200
          hover:border-alisto-primary
          hover:bg-[#F5F0F5]
          active:scale-[0.99]
          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-alisto-primary
          sm:text-[14px]
        "
      >
        <span>Tingnan ang mga Ulat</span>

        <ArrowRight
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className="
            shrink-0 transition-transform
            duration-200
            group-hover:translate-x-1
          "
        />
      </button>
    </section>
  );
}
