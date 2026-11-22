
import { useNavigate } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";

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

export default function FarmerReportTracker({
  totalReports = 0,
  latestReport = null,
}: FarmerReportTrackerProps) {
  const navigate = useNavigate();

  const currentStep = latestReport
    ? statusStep[latestReport.status]
    : 0;

  return (
    <section
      aria-labelledby="report-tracker-title"
      className="flex min-w-0 flex-col rounded-[12px] border border-[#E9E0D5] bg-white p-3 shadow-[0_8px_24px_rgba(73,61,80,0.07)] sm:p-6"
    >
      {/* Heading */}
      <h2
        id="report-tracker-title"
        className="font-[family-name:var(--font-display)] text-[14px] font-extrabold uppercase leading-[1.15] tracking-normal text-[#493D50] sm:text-[24px]"
      >
        Aking mga Ulat
      </h2>

      {/* Total reports */}
      <div className="mt-2 flex items-baseline gap-1.5">
        <span className="text-[20px] font-extrabold tabular-nums leading-none text-[#617D30] sm:text-[28px]">
          {totalReports}
        </span>

        <span className="text-[10px] font-medium leading-tight text-[#795D44] sm:text-xs">
          kabuuang ulat
        </span>
      </div>

      {latestReport ? (
        <div className="mt-3 min-w-0">
          <p className="text-[10px] text-[#92774F] sm:text-xs">
            Pinakahuling ulat
          </p>

          <p
            className="mt-1 truncate text-[11px] font-bold text-[#493D50] sm:text-sm"
            title={latestReport.title}
          >
            {latestReport.title}
          </p>

          {/* Three-circle report progress */}
          <div
            className="mt-3"
            role="group"
            aria-label={`Kalagayan ng ulat: ${
              steps[currentStep - 1].label
            }`}
          >
            <div className="relative flex items-center justify-between px-2">
              {/* Inactive line */}
              <div className="absolute left-4 right-4 top-1/2 h-[2px] -translate-y-1/2 bg-[#E2E4D3]" />

              {/* Active line */}
              <div
                className="absolute left-4 top-1/2 h-[2px] -translate-y-1/2 bg-[#617D30]"
                style={{
                  width:
                    currentStep === 1
                      ? "0%"
                      : currentStep === 2
                        ? "calc((100% - 32px) / 2)"
                        : "calc(100% - 32px)",
                }}
              />

              {steps.map((step, index) => {
                const completed = index + 1 <= currentStep;

                return (
                  <span
                    key={step.status}
                    className={`relative z-10 flex h-5 w-5 items-center justify-center rounded-full border-[1.5px] ${
                      completed
                        ? "border-[#617D30] bg-[#617D30] text-white"
                        : "border-[#CFC9B8] bg-[#FFF8EC]"
                    }`}
                  >
                    {completed && (
                      <Check
                        size={12}
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                );
              })}
            </div>

            {/* Step labels */}
            <div className="mt-2 grid grid-cols-3 gap-0.5 text-center">
              {steps.map((step) => (
                <span
                  key={step.status}
                  className="text-[8px] font-bold leading-tight text-[#493D50] sm:text-[11px]"
                >
                  {step.label}
                </span>
              ))}
            </div>
          </div>

          <p className="mt-2 text-center text-[10px] font-semibold text-[#617D30] sm:text-xs">
            {currentStep === 1
              ? "Naisumite na"
              : currentStep === 2
                ? "Kasalukuyang sinusuri"
                : "Nalutas na"}
          </p>
        </div>
      ) : (
        /* No reports yet */
        <div className="mt-3 flex min-h-[65px] items-center justify-center rounded-[12px] bg-[#F1F2E1]/60 px-2 text-center sm:min-h-[80px]">
          <p className="text-[10px] font-medium text-[#665B49] sm:text-sm">
            Wala pang ulat
          </p>
        </div>
      )}

      {/* Navigation button */}
      <button
        type="button"
        onClick={() => navigate("/farmer/reports")}
        className="group mt-3 flex min-h-[40px] w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#603D59] px-3 py-2 text-[12px] font-bold text-white shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#79516F] hover:shadow-[0_6px_16px_rgba(73,61,80,0.24)] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#603D59] sm:mt-5 sm:min-h-[44px] sm:text-sm"
      >
        <span className="leading-none">Mga Ulat</span>

        <ArrowUpRight
          size={16}
          strokeWidth={2}
          aria-hidden="true"
          className="shrink-0 self-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </button>
    </section>
  );
}
