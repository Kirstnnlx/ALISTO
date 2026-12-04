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

function normalizeStatus(rawStatus?: string | null):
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
      return "Nalutas / nakumpleto na ang iyong ulat.";
    default:
      return "Natanggap na ang iyong ulat.";
  }
}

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

function ReportIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-7 w-7" aria-hidden="true" fill="none">
      <rect x="9" y="7" width="28" height="36" rx="5" fill="#C5A582" />
      <rect x="13" y="11" width="20" height="28" rx="3" fill="#FFFAF0" />
      <rect x="17" y="4" width="12" height="10" rx="3" fill="#796078" />
      <path
        d="M17 20H29M17 25H29M17 30H24"
        stroke="#B9A184"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M35 42V25"
        stroke="#608447"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path d="M35 35C26 35 25 28 25 25C32 25 35 29 35 35Z" fill="#9AB46D" />
      <path d="M35 30C43 30 45 23 45 20C38 20 35 25 35 30Z" fill="#B4C38B" />
    </svg>
  );
}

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
        rounded-[18px]
        border border-[#D6C8B9]
        bg-white
        p-3.5 sm:p-5
      "
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="report-tracker-title"
          className="
            font-display
            text-[17px] font-extrabold
            leading-tight tracking-tight
            text-[#392C3D]
            sm:text-[22px]
          "
        >
          Aking mga Ulat
        </h2>

        <span
          className="
            shrink-0 text-[12px]
            font-semibold tabular-nums
            text-[#5C4938]
            sm:text-[13px]
          "
        >
          {totalReports} ulat
        </span>
      </div>

      {latestReport && normalizedStatus ? (
        <div
          className="
            mt-3 min-w-0
            rounded-xl
            border border-[#E5DCD0]
            bg-[#FAF7F1]
            p-2.5 sm:p-3
          "
        >
          {formattedRevisitDate && (
            <div className="mb-2.5 flex items-center gap-2 rounded-[9px] border border-[#B7CAA3] bg-[#EEF5E6] px-2.5 py-1.5 text-[#354E2A]">
              <CalendarClock size={15} strokeWidth={2.3} className="shrink-0" />
              <span className="text-[11px] font-bold leading-snug sm:text-[12px]">
                May Nakatakdang Pagbisita: {formattedRevisitDate}
              </span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <p className="text-[12px] font-semibold text-[#5C4938]">
              Pinakahuling Ulat
            </p>

            {latestReport.referenceNo && (
              <span
                className="
                  rounded-full
                  border border-[#DFD4C6]
                  bg-white
                  px-2 py-0.5
                  text-[10.5px] font-semibold
                  tracking-wide text-[#5C4938]
                  sm:px-2.5 sm:text-[11px]
                "
              >
                {latestReport.referenceNo}
              </span>
            )}
          </div>

          <div className="mt-2 flex items-start gap-2.5">
            <div
              className="
                mt-0.5 flex h-9 w-9 shrink-0
                items-center justify-center
                rounded-[10px]
                bg-[#F0E7D7]
              "
            >
              <ReportIcon />
            </div>

            <div className="min-w-0 flex-1">
              <p
                className="
                  wrap-break-word text-[14px]
                  font-bold leading-snug
                  text-[#392C3D]
                "
              >
                {latestReport.title}
              </p>

              {latestReport.description && (
                <p
                  className="
                    mt-1 line-clamp-2
                    wrap-break-word text-[12px]
                    leading-relaxed text-[#4F4033]
                  "
                >
                  {latestReport.description}
                </p>
              )}

              {formattedTimestamp && (
                <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#6E5641] sm:text-[12px]">
                  <Clock size={12} className="shrink-0 text-[#795D44]" />
                  <span>{formattedTimestamp}</span>
                </p>
              )}
            </div>
          </div>

          <div className="my-2.5 h-px bg-[#E5DCD0]" />

          <div
            className={`flex items-center justify-center gap-1.5 text-center text-[12px] font-semibold leading-snug sm:text-[13px] ${
              isRejected
                ? "text-[#7A382E]"
                : isNeedsInfo
                  ? "text-[#8A5A14]"
                  : isResolved
                    ? "text-[#52743B]"
                    : "text-[#493548]"
            }`}
          >
            {isRejected && (
              <XCircle size={15} strokeWidth={2.2} className="shrink-0" />
            )}
            {isNeedsInfo && (
              <AlertCircle size={15} strokeWidth={2.2} className="shrink-0" />
            )}
            <span>{getStatusMessage(normalizedStatus)}</span>
          </div>

          {!isRejected && currentStep > 0 && (
            <div
              className="mt-3"
              role="group"
              aria-label={`Kalagayan ng ulat: ${steps[currentStep - 1].label}`}
            >
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="
                    absolute left-[16.6667%]
                    right-[16.6667%] top-2.75
                    flex h-0.5
                  "
                >
                  {[1, 2].map((step) => (
                    <div
                      key={step}
                      className={`h-full flex-1 ${
                        currentStep > step ? "bg-[#608447]" : "bg-[#D6C8B9]"
                      }`}
                    />
                  ))}
                </div>

                <ol className="relative grid grid-cols-3">
                  {steps.map((step, index) => {
                    const stepNumber = index + 1;
                    const completed = stepNumber < currentStep || isResolved;
                    const active = stepNumber === currentStep && !completed;

                    return (
                      <li
                        key={step.key}
                        aria-current={active ? "step" : undefined}
                        className="
                          flex min-w-0 flex-col
                          items-center gap-1.5
                          text-center
                        "
                      >
                        <span
                          className={`relative z-10 flex h-6 w-6 items-center justify-center rounded-full border ${
                            completed
                              ? "border-[#608447] bg-[#608447] text-white"
                              : active
                                ? "border-[#493548] bg-[#493548] text-white ring-[3px] ring-[#E5DAE5]"
                                : "border-[#CFC2B5] bg-white text-[#5C4938]"
                          }`}
                        >
                          {completed ? (
                            <Check
                              size={14}
                              strokeWidth={2.5}
                              aria-hidden="true"
                            />
                          ) : (
                            <span
                              className="text-[11px] font-semibold"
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
                                ? "font-bold text-[#493548]"
                                : "font-medium text-[#5C4938]"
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
        <div
          className="
            mt-3 flex min-h-19
            items-center gap-3
            rounded-xl
            border border-[#E5DCD0]
            bg-[#FAF7F1]
            p-3
          "
        >
          <DashboardIllustration
            name="empty-reports"
            className="h-14 w-14 shrink-0 sm:h-16 sm:w-16"
          />

          <div className="min-w-0">
            <p className="text-[13px] font-bold text-[#392C3D]">
              {totalReports === 0
                ? "Wala ka pang ulat"
                : "Tingnan ang iyong mga ulat"}
            </p>

            <p className="mt-0.5 text-[12px] leading-snug text-[#5C4938]">
              Dito makikita ang iyong mga ulat.
            </p>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => navigate("/farmer/reports")}
        className="
          group mt-3
          flex min-h-11 w-full
          cursor-pointer items-center
          justify-center gap-2
          rounded-xl
          border border-[#B8A7B6]
          bg-white
          px-3 py-2
          text-[13px] font-bold
          text-[#493548]
          transition-all duration-200
          hover:border-[#493548]
          hover:bg-[#F5F0F5]
          active:scale-[0.98]
          focus-visible:outline
          focus-visible:outline-offset-4
          focus-visible:outline-[#493548]
          sm:text-[14px]
        "
      >
        <span>Tingnan ang mga Ulat</span>

        <ArrowRight
          size={16}
          strokeWidth={2}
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