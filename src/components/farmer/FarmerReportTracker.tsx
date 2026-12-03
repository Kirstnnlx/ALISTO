import { useNavigate } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import DashboardIllustration from "./DashboardIllustration";

type ReportStatus = "submitted" | "reviewing" | "resolved";

type LatestReport = {
  title: string;
  status: ReportStatus;
};

type FarmerReportTrackerProps = {
  totalReports?: number;
  latestReport?: LatestReport | null;
};

const steps = [
  { label: "Naisumite", status: "submitted" },
  { label: "Sinusuri", status: "reviewing" },
  { label: "Nalutas", status: "resolved" },
] as const;

const statusStep: Record<ReportStatus, number> = {
  submitted: 1,
  reviewing: 2,
  resolved: 3,
};

const statusMessages: Record<ReportStatus, string> = {
  submitted: "Natanggap na ang iyong ulat.",
  reviewing: "Sinusuri na ang iyong ulat.",
  resolved: "Nalutas na ang iyong ulat.",
};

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

  const currentStep = latestReport ? (statusStep[latestReport.status] ?? 0) : 0;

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
      {/* Heading and report count */}
      <div className="flex items-center justify-between gap-2">
        <h2
          id="report-tracker-title"
          className="
            font-[family-name:var(--font-display)]
            text-[18px] font-extrabold
            leading-tight tracking-[-0.025em]
            text-[#392C3D]
            sm:text-[22px]
          "
        >
          Aking mga Ulat
        </h2>

        <span
          className="
            shrink-0 text-[12px]
            font-medium tabular-nums
            text-[#756353]
            sm:text-[13px]
          "
        >
          {totalReports} ulat
        </span>
      </div>

      {latestReport ? (
        <div
          className="
            mt-3 min-w-0
            rounded-[12px]
            border border-[#E5DCD0]
            bg-[#FAF7F1]
            p-3
          "
        >
          {/* Latest report label */}
          <p className="text-[12px] font-medium text-[#756353]">
            Pinakahuling Ulat
          </p>

          {/* Latest report details */}
          <div className="mt-2 flex items-center gap-2">
            <div
              className="
                flex h-9 w-9 shrink-0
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
                  break-words text-[14px]
                  font-bold leading-snug
                  text-[#392C3D]
                "
              >
                {latestReport.title}
              </p>
            </div>
          </div>

          {/* Subtle divider */}
          <div className="my-2.5 h-px bg-[#E5DCD0]" />

          {/* Current report status */}
          <p
            className={`text-center text-[12px] font-semibold leading-snug sm:text-[13px] ${
              currentStep === 3 ? "text-[#52743B]" : "text-[#493548]"
            }`}
          >
            {statusMessages[latestReport.status] ??
              "Wala pang bagong impormasyon."}
          </p>

          {/* Three-step progress tracker */}
          {currentStep > 0 && (
            <div
              className="mt-3"
              role="group"
              aria-label={`Kalagayan ng ulat: ${steps[currentStep - 1].label}`}
            >
              <div className="relative">
                {/* Connecting lines */}
                <div
                  aria-hidden="true"
                  className="
                    absolute left-[16.6667%]
                    right-[16.6667%] top-[11px]
                    flex h-[2px]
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

                {/* Progress circles and labels */}
                <ol className="relative grid grid-cols-3">
                  {steps.map((step, index) => {
                    const stepNumber = index + 1;

                    const completed =
                      stepNumber < currentStep ||
                      currentStep === 3 ||
                      (currentStep === 1 && stepNumber === 1);

                    const active = stepNumber === currentStep && !completed;

                    return (
                      <li
                        key={step.status}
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
                                : "border-[#CFC2B5] bg-white text-[#756353]"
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
                          className={`text-[12px] leading-tight ${
                            completed
                              ? "font-semibold text-[#52743B]"
                              : active
                                ? "font-bold text-[#493548]"
                                : "font-medium text-[#756353]"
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
        /* Original empty state with smaller sizing */
        <div
          className="
            mt-3 flex min-h-[76px]
            items-center gap-3
            rounded-[12px]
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

            <p className="mt-0.5 text-[12px] leading-snug text-[#756353]">
              Dito makikita ang iyong mga ulat.
            </p>
          </div>
        </div>
      )}

      {/* Reports navigation button */}
      <button
        type="button"
        onClick={() => navigate("/farmer/reports")}
        className="
          group mt-3
          flex min-h-[44px] w-full
          cursor-pointer items-center
          justify-center gap-2
          rounded-[12px]
          border border-[#B8A7B6]
          bg-white
          px-3 py-2
          text-[14px] font-bold
          text-[#493548]
          transition-all duration-200
          hover:border-[#493548]
          hover:bg-[#F5F0F5]
          active:scale-[0.98]
          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-[#493548]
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
