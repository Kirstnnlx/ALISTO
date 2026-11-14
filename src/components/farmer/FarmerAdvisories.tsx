
import { ArrowRight, Leaf } from "lucide-react";

type Advisory = {
  id: number;
  type: "Abiso" | "Payo";
  title: string;
  description: string;
  image: string;
};

const advisories: Advisory[] = [
  {
    id: 1,
    type: "Abiso",
    title: "Bantayan ang Peste sa Palay",
    description:
      "Suriin ang palay kung may kakaibang kulay o pinsala sa mga dahon.",
    image: "/images/advisories/inspection.jpg",
  },
  {
    id: 2,
    type: "Payo",
    title: "Suriin ang Pananim",
    description:
      "Tingnan ang mga dahon at tangkay nang regular upang maagapan ang mga problema.",
    image: "/images/advisories/prevention.jpg",
  },
  {
    id: 3,
    type: "Payo",
    title: "Linisin ang Sakahan",
    description:
      "Panatilihing malinis ang kagamitan at paligid ng iyong sakahan.",
    image: "/images/advisories/reporting.jpg",
  },
];

function AdvisoryPhoto({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  return (
    <div className="relative aspect-[16/10] overflow-hidden bg-[#DCE8CF]">
      <div className="absolute inset-0 flex items-center justify-center text-[#78905F]">
        <Leaf size={48} strokeWidth={1.3} />
      </div>

      <img
        src={src}
        alt={alt}
        loading="lazy"
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
        className="relative h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
      />
    </div>
  );
}

export default function FarmerAdvisories() {
  return (
    <section aria-labelledby="farmer-advisories-title">
      {/* SECTION HEADING */}
      <div className="mb-7">
        <div className="mb-3 flex items-center gap-3">
          <span className="h-[2px] w-8 bg-[#A66F66]" />

          <p className="text-[11px] font-bold uppercase tracking-[0.17em] text-[#78885D]">
            Gabay sa Pagsasaka
          </p>
        </div>

        <h2
          id="farmer-advisories-title"
          className="font-[family-name:var(--font-display)] text-[27px] font-extrabold leading-tight text-[#493D50] sm:text-[33px]"
        >
          Mga Abiso at Payo
        </h2>

        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#665B49]">
          Mga simpleng paalala para sa pangangalaga ng
          iyong sakahan.
        </p>
      </div>

      {/* THREE ADVISORY CARDS */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {advisories.map((advisory) => {
          const isNotice = advisory.type === "Abiso";

          return (
            <article
              key={advisory.id}
              className="group flex h-full flex-col overflow-hidden rounded-[22px] bg-[#FFF9F0] shadow-[0_8px_24px_rgba(73,61,80,0.055)] transition-transform duration-300 hover:-translate-y-1"
            >
              <AdvisoryPhoto
                src={advisory.image}
                alt={advisory.title}
              />

              <div className="flex flex-1 flex-col p-5 sm:p-6">
                <span
                  className={`w-fit rounded-full px-3 py-1 text-[11px] font-extrabold ${
                    isNotice
                      ? "bg-[#F5E1D8] text-[#9B5F52]"
                      : "bg-[#E3EDD7] text-[#617D30]"
                  }`}
                >
                  {advisory.type}
                </span>

                <h3 className="mt-4 font-[family-name:var(--font-display)] text-xl font-bold leading-snug text-[#493D50]">
                  {advisory.title}
                </h3>

                <p className="mt-3 flex-1 text-sm leading-6 text-[#665B49]">
                  {advisory.description}
                </p>

                <div className="mt-5 flex items-center gap-2 border-t border-[#E8E5D9] pt-4 text-sm font-bold text-[#617D30]">
                  <span>Basahin ang Payo</span>
                  <ArrowRight size={17} />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-[#8B806E]">
        Mga halimbawang nilalaman para sa disenyo.
      </p>
    </section>
  );
}
