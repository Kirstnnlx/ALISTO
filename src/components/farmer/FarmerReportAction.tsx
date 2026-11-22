
import { useNavigate } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

function CropProblemIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-7 w-7"
      aria-hidden="true"
    >
      <path
        d="M24 40V17"
        stroke="#557A37"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M24 30C10 30 7 20 8 13C18 13 24 19 24 30Z"
        fill="#8FBF59"
      />
      <path
        d="M24 24C38 24 41 14 40 8C30 8 24 14 24 24Z"
        fill="#5E9C4A"
      />
      <circle cx="17" cy="21" r="4.5" fill="#B75C48" />
      <circle cx="32" cy="16" r="2.8" fill="#C7834F" />
      <path
        d="M9 40H39"
        stroke="#9B754A"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FarmSupportIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-7 w-7"
      aria-hidden="true"
    >
      <path
        d="M10 20L24 9L38 20V35H10V20Z"
        fill="#E7B46A"
      />
      <path
        d="M7 21L24 7L41 21"
        stroke="#A97540"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <rect
        x="17"
        y="23"
        width="14"
        height="17"
        rx="3"
        fill="#FFF0C8"
      />
      <path
        d="M24 27V36M19.5 31.5H28.5"
        stroke="#66934B"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M7 40C13 36 18 36 24 40C30 36 35 36 41 40"
        stroke="#A66F66"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

const services = [
  {
    label: "Problema sa Pananim",
    Icon: CropProblemIcon,
    background: "bg-[#E8EDCE]",
  },
  {
    label: "Tulong sa Sakahan",
    Icon: FarmSupportIcon,
    background: "bg-[#F3DFCE]",
  },
];

export default function FarmerReportAction() {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="report-action-title"
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[12px] bg-[#603D59] p-3 text-white shadow-[0_8px_24px_rgba(73,61,80,0.10)] sm:p-6"
    >
      {/* Background decoration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full border-[22px] border-[#A66F66]/20"
      />

      <div className="relative z-10 flex flex-col">
        {/* Heading */}
        <h2
          id="report-action-title"
          className="font-[family-name:var(--font-display)] text-[14px] font-extrabold uppercase leading-[1.15] tracking-normal text-white sm:text-[24px]"
        >
          Kailangan ng Tulong?
        </h2>

        {/* Description */}
        <p className="mt-1.5 text-[10px] leading-[1.4] text-white/85 sm:mt-2 sm:text-sm">
          Mag-ulat o humingi ng tulong.
        </p>

        {/* Informational service pills */}
        <div className="mt-3 flex flex-col gap-1.5 sm:mt-4 sm:gap-2">
          {services.map(({ label, Icon, background }) => (
            <div
              key={label}
              className="flex min-w-0 items-center gap-1.5 rounded-full bg-[#FFF8EC]/70 px-1.5 py-1 sm:gap-2 sm:px-2 sm:py-1.5"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${background}`}
              >
                <Icon />
              </span>

              <span className="min-w-0 text-[10px] font-bold leading-[1.2] text-[#493D50] sm:text-xs">
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* Main reporting button */}
        <button
          type="button"
          onClick={() => navigate("/farmer/report")}
          className="group mt-3 flex min-h-[40px] w-full min-w-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FFF1D3] px-3 py-2 text-[12px] font-bold text-[#493D50] shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-[#F7DBA3] hover:shadow-[0_6px_16px_rgba(30,20,30,0.22)] active:translate-y-0 active:scale-[0.98] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:mt-5 sm:min-h-[44px] sm:text-sm"
        >
          <span className="leading-none">Mag-ulat</span>

          <ArrowUpRight
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            className="shrink-0 self-center transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </button>
      </div>
    </section>
  );
}
