import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import DashboardIllustration from "./DashboardIllustration";

const services = [
  {
    label: "Problema sa Pananim",
    illustration: "crop-problem",
  },
  {
    label: "Tulong sa Sakahan",
    illustration: "farm-help",
  },
] as const;

export default function FarmerReportAction() {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="report-action-title"
      className="
        relative isolate
        flex min-w-0 flex-col
        overflow-hidden
        rounded-[16px]
        border border-[#403345]
        bg-alisto-primary
        p-3.5 text-white
        sm:p-5
      "
    >
      {/* SUBTLE BACKGROUND DETAIL */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          -right-24 -top-24 -z-10
          h-64 w-64 rounded-full
          bg-[#A66F66]/15 blur-[65px]
        "
      />

      {/* HEADING */}

      <div>
        <h2
          id="report-action-title"
          className="
            font-display
            text-[20px] font-extrabold
            leading-tight tracking-tight
            text-white
            sm:text-[23px]
          "
        >
          Kailangan ng Tulong?
        </h2>

        <p
          className="
            mt-1
            text-[12px] leading-snug
            text-[#EDE1E8]
            sm:text-[13px]
          "
        >
          Ipaalam sa amin.
        </p>
      </div>

      {/* SERVICE TILES */}

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:gap-3">
        {services.map(({ label, illustration }) => (
          <div
            key={label}
            className="
              flex min-w-0 flex-col
              items-center justify-center
              gap-1.5
              rounded-[11px]
              border border-[#807084]
              bg-white/[0.065]
              px-2 py-2.5
              text-center
              sm:px-3 sm:py-3.5
            "
          >
            <DashboardIllustration
              name={illustration}
              className="
                h-[64px] w-[64px] shrink-0
                drop-shadow-[0_3px_4px_rgba(0,0,0,0.10)]
                sm:h-[76px] sm:w-[76px]
              "
            />

            <span
              className="
                font-display
                text-[12px] font-bold
                leading-snug text-white
                sm:text-[13px]
              "
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* MAIN REPORTING BUTTON */}

      <button
        type="button"
        onClick={() => navigate("/farmer/report")}
        className="
          group mt-3
          flex min-h-[44px] w-full
          cursor-pointer items-center
          justify-center gap-2
          rounded-[10px]
          border border-white
          bg-white
          px-3 py-2
          font-sans
          text-[14px] font-bold
          text-alisto-primary
          transition-all duration-200
          hover:bg-[#F5F0F5]
          active:scale-[0.99]
          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-white
        "
      >
        <span>Mag-ulat</span>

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
