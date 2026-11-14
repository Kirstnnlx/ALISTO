
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bug,
  FilePlus2,
  Leaf,
  Plus,
  TriangleAlert,
} from "lucide-react";

const reportTypes = [
  { label: "Peste sa Pananim", icon: Bug },
  { label: "Sakit sa Pananim", icon: Leaf },
  { label: "Iba pang Banta", icon: TriangleAlert },
];

export default function FarmerReportAction() {
  const navigate = useNavigate();

  return (
    <section
      aria-labelledby="report-action-title"
      className="relative flex h-full min-h-[450px] flex-col overflow-hidden rounded-[26px] bg-[#603D59] p-6 text-white shadow-[0_12px_30px_rgba(73,61,80,0.10)] sm:p-7"
    >
      {/* Subtle decorative shapes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 -right-24 h-72 w-72 rounded-full border-[40px] border-[#A66F66]/20"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-36 -left-20 h-52 w-[125%] rotate-[-7deg] rounded-[50%] bg-[#A66F66]/15"
      />

      {/* Title and description */}
      <div className="relative z-10 flex items-start gap-4">
        <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[18px] bg-white/10 sm:h-20 sm:w-20">
          <FilePlus2
            size={36}
            strokeWidth={1.6}
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 border-l border-white/25 pl-4">
          <h2
            id="report-action-title"
            className="font-[family-name:var(--font-display)] text-[25px] font-extrabold leading-[1.12] sm:text-[29px]"
          >
            Mag-ulat ng
            <br />
            Peste o Sakit
          </h2>

          <p className="mt-3 max-w-[320px] text-sm leading-6 text-white/90">
            Ipaalam ang napansing peste o sakit sa
            iyong pananim upang ito ay masuri.
          </p>
        </div>
      </div>

      {/* Reporting categories */}
      <div className="relative z-10 mt-6 grid grid-cols-3 divide-x divide-white/20">
        {reportTypes.map(({ label, icon: Icon }) => (
          <div
            key={label}
            className="flex min-w-0 flex-col items-center gap-2 px-1 text-center sm:px-3"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-[15px] bg-[#FFF1D3] text-[#603D59] sm:h-14 sm:w-14">
              <Icon
                size={25}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </span>

            <span className="max-w-[110px] text-[11px] font-bold leading-4 sm:text-xs sm:leading-5">
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Main button */}
      <div className="relative z-10 mt-auto pt-6">
        <button
          type="button"
          onClick={() => navigate("/farmer/report")}
          className="mx-auto flex min-h-[54px] w-full max-w-[320px] items-center justify-center gap-3 rounded-full bg-[#FFF1D3] px-5 py-3 text-sm font-bold text-[#493D50] shadow-[0_6px_15px_rgba(32,20,32,0.12)] transition-all hover:-translate-y-0.5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-base"
        >
          <Plus size={21} aria-hidden="true" />
          Gumawa ng Ulat
          <ArrowRight size={20} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
