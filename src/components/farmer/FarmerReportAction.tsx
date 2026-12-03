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
        flex min-w-0 flex-col
        rounded-[18px]
        border border-[#3D2C3C]
        bg-[#493548]
        p-3.5 text-white
        sm:p-5
      "
    >
      {/* HEADING */}

      <div>
        <h2
          id="report-action-title"
          className="
            font-[family-name:var(--font-display)]
            text-[18px] font-extrabold
            leading-tight tracking-[-0.025em]
            text-white
            sm:text-[22px]
          "
        >
          Kailangan ng Tulong?
        </h2>

        <p
          className="
            mt-1 text-[13px]
            leading-snug text-[#EDE1E8]
            sm:text-sm
          "
        >
          Ipaalam sa amin.
        </p>
      </div>

      {/* SERVICE TILES */}

      <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3">
        {services.map(({ label, illustration }) => (
          <div
            key={label}
            className="
              flex min-w-0 flex-col
              items-center justify-center
              gap-1.5
              rounded-[12px]
              border border-[#70566E]
              bg-[#543E53]
              px-2 py-2.5
              text-center
              sm:px-3 sm:py-3
            "
          >
            <DashboardIllustration
              name={illustration}
              className="
                h-14 w-14 shrink-0
                sm:h-[68px] sm:w-[68px]
              "
            />

            <span
              className="
                text-[13px] font-semibold
                leading-snug text-white
                sm:text-[14px]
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
          rounded-[12px]
          border border-[#E8DDE7]
          bg-white
          px-3 py-2
          text-[14px] font-bold
          text-[#493548]
          transition-all duration-200
          hover:bg-[#F5F0F5]
          active:scale-[0.98]
          focus-visible:outline
          focus-visible:outline-2
          focus-visible:outline-offset-4
          focus-visible:outline-white
        "
      >
        <span>Mag-ulat</span>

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
