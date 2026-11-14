
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ClipboardList,
  Sprout,
} from "lucide-react";

type ReportStatus = "submitted" | "in_progress" | "resolved";

type Report = {
  id: string;
  title: string;
  crop: string;
  submittedAt: string;
  status: ReportStatus;
  image?: string;
};

// Temporary frontend data.
// Replace with actual Supabase report data later.
const latestReport: Report = {
  id: "RPT-001",
  title: "Posibleng peste sa palay",
  crop: "Palay",
  submittedAt: "Nobyembre 12, 2026",
  status: "in_progress",
};

const stages = [
  {
    label: "Naipadala",
    description: "Natanggap na ang iyong ulat.",
  },
  {
    label: "Sinusuri",
    description: "Tinitingnan at sinusuri na.",
  },
  {
    label: "Tapos na",
    description: "May resulta na.",
  },
];

const statusIndex: Record<ReportStatus, number> = {
  submitted: 0,
  in_progress: 1,
  resolved: 2,
};

export default function FarmerReportTracker() {
  const navigate = useNavigate();
  const currentIndex = statusIndex[latestReport.status];

  return (
    <section
      aria-labelledby="report-tracker-title"
      className="flex h-full min-h-[450px] min-w-0 flex-col rounded-[26px] border border-[#E9E0D5] bg-white p-6 shadow-[0_12px_30px_rgba(73,61,80,0.07)] sm:p-7"
    >
      {/* Title and description */}
      <div className="flex items-start gap-4">
        <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[18px] bg-[#E9F0DF] text-[#617D30] sm:h-20 sm:w-20">
          <ClipboardList
            size={34}
            strokeWidth={1.7}
            aria-hidden="true"
          />
        </span>

        <div className="min-w-0 border-l border-[#CFC8BE] pl-4">
          <h2
            id="report-tracker-title"
            className="font-[family-name:var(--font-display)] text-[24px] font-extrabold leading-[1.15] text-[#493D50] sm:text-[28px]"
          >
            Subaybayan ang
            <br />
            Iyong mga Ulat
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#665B49]">
            Tingnan ang pinakabagong ulat at ang
            kalagayan nito.
          </p>
        </div>
      </div>

      {/* Latest report summary */}
      <div className="mt-4 flex items-center gap-3 rounded-[18px] border border-[#E9E0D5] bg-[#FFF9F1] p-3">
        {latestReport.image ? (
          <img
            src={latestReport.image}
            alt={`Larawan ng ${latestReport.crop}`}
            className="h-[70px] w-[70px] shrink-0 rounded-[13px] object-cover"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-[70px] w-[70px] shrink-0 items-center justify-center rounded-[13px] bg-[#E9F0DF] text-[#617D30]"
          >
            <Sprout size={31} strokeWidth={1.5} />
          </div>
        )}

        <div className="min-w-0">
          <p className="text-sm font-extrabold leading-5 text-[#493D50]">
            {latestReport.title}
          </p>

          <p className="mt-1.5 flex items-center gap-2 text-xs text-[#665B49]">
            <CalendarDays
              size={15}
              className="shrink-0 text-[#617D30]"
            />
            {latestReport.submittedAt}
          </p>

          <p className="mt-1 flex items-center gap-2 text-xs text-[#665B49]">
            <Sprout
              size={15}
              className="shrink-0 text-[#617D30]"
            />
            {latestReport.crop}
          </p>
        </div>
      </div>

      {/* Three-step progress tracker */}
      <div className="mt-4 rounded-[18px] bg-[#F2F5E9] px-2 py-4 sm:px-4">
        <div
          className="grid grid-cols-3"
          aria-label="Progreso ng ulat"
        >
          {stages.map((stage, index) => {
            const reached = index <= currentIndex;
            const completed = index < currentIndex;
            const active = index === currentIndex;

            return (
              <div
                key={stage.label}
                className="relative flex min-w-0 flex-col items-center text-center"
                aria-current={active ? "step" : undefined}
              >
                {index > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-1/2 top-[17px] h-[3px] ${
                      reached
                        ? "bg-[#718C4B]"
                        : "bg-[#C9CBC2]"
                    }`}
                  />
                )}

                {index < stages.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-1/2 right-0 top-[17px] h-[3px] ${
                      completed
                        ? "bg-[#718C4B]"
                        : "bg-[#C9CBC2]"
                    }`}
                  />
                )}

                <span
                  className={`relative z-10 flex h-9 w-9 items-center justify-center rounded-full border-[3px] ${
                    reached
                      ? "border-[#718C4B] bg-[#718C4B] text-white"
                      : "border-[#C9CBC2] bg-white text-[#8A8D83]"
                  }`}
                >
                  {reached ? (
                    <Check
                      size={19}
                      strokeWidth={2.6}
                      aria-hidden="true"
                    />
                  ) : (
                    <span className="text-xs font-bold">
                      {index + 1}
                    </span>
                  )}
                </span>

                <p
                  className={`mt-2 text-[11px] font-extrabold sm:text-xs ${
                    reached
                      ? "text-[#493D50]"
                      : "text-[#77766F]"
                  }`}
                >
                  {stage.label}
                </p>

                <p className="mt-1 max-w-[115px] text-[10px] leading-4 text-[#665B49]">
                  {stage.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main button */}
      <div className="mt-auto pt-4">
        <button
          type="button"
          onClick={() => navigate("/farmer/reports")}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[15px] bg-[#603D59] px-3 py-3 text-sm font-bold text-white transition-colors hover:bg-[#493D50] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#603D59]"
        >
          <ClipboardList size={19} aria-hidden="true" />
          Tingnan ang Aking mga Ulat
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
