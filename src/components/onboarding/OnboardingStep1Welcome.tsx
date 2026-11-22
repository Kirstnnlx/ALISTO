
import { ArrowRight } from "lucide-react";

type OnboardingStep1WelcomeProps = {
  farmerName?: string | null;
  onNext: () => void;
};

/* =========================================
   MULTICOLORED SVG ILLUSTRATIONS
========================================= */

function PestIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 50C13 30 24 16 49 12C51 36 39 50 12 50Z"
        fill="#A7C96A"
      />
      <path
        d="M12 50C24 36 34 27 49 12"
        stroke="#47752B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M26 39L22 27M34 31L45 31"
        stroke="#47752B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse cx="40" cy="43" rx="10" ry="12" fill="#E67C50" />
      <ellipse cx="40" cy="43" rx="6.5" ry="9" fill="#F5A36D" />
      <path d="M40 35V51" stroke="#A74E3D" strokeWidth="2" />
      <circle cx="37" cy="41" r="1.5" fill="#A74E3D" />
      <circle cx="43" cy="46" r="1.5" fill="#A74E3D" />
      <path
        d="M35 33L31 28M45 33L49 28M30 42L25 39M50 42L55 39M31 49L26 53M49 49L54 53"
        stroke="#A74E3D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M14 14L16 9L18 14L23 16L18 18L16 23L14 18L9 16Z"
        fill="#E9B54C"
      />
    </svg>
  );
}

function AssistanceIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M9 34L19 27L31 34L43 27L55 34L43 49H21L9 34Z"
        fill="#F2BD7D"
        stroke="#BB8150"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M9 34L23 44M55 34L41 44"
        stroke="#BB8150"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M32 15C26 8 15 13 17 23C19 31 32 38 32 38S45 31 47 23C49 13 38 8 32 15Z"
        fill="#A8CD7C"
        stroke="#5D8D47"
        strokeWidth="2.5"
      />
      <path
        d="M26 24L30 28L38 20"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function TrackingIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="13"
        y="11"
        width="38"
        height="45"
        rx="6"
        fill="#F9F4E9"
        stroke="#79618D"
        strokeWidth="2.5"
      />
      <rect
        x="23"
        y="7"
        width="18"
        height="9"
        rx="3"
        fill="#C9B6D6"
      />
      <circle cx="23" cy="28" r="5" fill="#A7C96A" />
      <path
        d="M20.5 28L22.5 30L26 26"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 28H43"
        stroke="#79618D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="23" cy="43" r="5" fill="#F2BD7D" />
      <path
        d="M23 40V43L25 45"
        stroke="#A97540"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M33 43H43"
        stroke="#79618D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* =========================================
   FEATURE CARD DATA
========================================= */

const features = [
  {
    title: "Mag-ulat ng Peste o Sakit",
    description:
      "Iulat ang problema sa iyong pananim at magdagdag ng larawan.",
    Icon: PestIllustration,
  },
  {
    title: "Humingi ng Tulong",
    description:
      "Ipaabot ang kailangan mong tulong sa tanggapan ng agrikultura.",
    Icon: AssistanceIllustration,
  },
  {
    title: "Subaybayan ang Ulat",
    description:
      "Tingnan ang katayuan at mga update sa iyong mga ulat.",
    Icon: TrackingIllustration,
  },
];

/* =========================================
   MAIN COMPONENT
========================================= */

export default function OnboardingStep1Welcome({
  farmerName,
  onNext,
}: OnboardingStep1WelcomeProps) {
  const displayName = farmerName?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-[#E8DDCC] bg-[#FFFDF9] shadow-[0_18px_55px_rgba(73,61,80,0.08)] sm:rounded-[30px]">
      {/* =====================================
          WELCOME HERO
      ===================================== */}
      <div className="relative px-5 pb-7 pt-7 sm:px-9 sm:pb-9 sm:pt-9 lg:px-11">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
          {/* Greeting */}
          <div>
            <h1 className="font-display text-[clamp(30px,7vw,44px)] font-extrabold leading-[1.12] tracking-tight text-[#493D50]">
              Kumusta,{" "}
              <span className="text-[#607F14]">
                {firstName}
              </span>
              !
            </h1>

            <p className="mt-4 max-w-[490px] text-[13px] leading-[1.85] text-[#795D44] sm:text-[15px]">
              Ang <strong>ALIS'TO</strong> ay katuwang mo
              sa pangangalaga ng iyong sakahan.
              Narito kami upang tulungan kang
              manatiling handa, makakuha ng
              mahahalagang impormasyon, at
              mapangalagaan ang iyong mga pananim.
            </p>
          </div>

          {/* =====================================
              MAYA MASCOT WITH GOLDEN AURA
          ===================================== */}
          <div className="relative flex flex-col items-center justify-center pt-3 lg:pt-0">
            {/* Maya speech bubble */}
            <div className="relative z-20 w-full max-w-[310px] rounded-[18px] border border-[#EBD8BA] bg-[#FFFBF4] px-4 py-3 text-center shadow-[0_6px_20px_rgba(73,61,80,0.06)]">
              <p className="text-[12px] font-semibold leading-[1.65] text-[#493D50] sm:text-[13px]">
                Ako si{" "}
                <strong className="font-extrabold text-[#607F14]">
                  Maya
                </strong>
                ! Narito ako para gabayan ka sa
                pagsisimula mo sa ALIS'TO.
              </p>

              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-[#EBD8BA] bg-[#FFFBF4]"
              />
            </div>

            {/* Maya and golden aura */}
            <div className="relative mt-4 flex h-[205px] w-full items-center justify-center sm:h-[235px] lg:h-[260px]">
              {/* Outer glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F8C96A]/35 blur-[45px] sm:h-[270px] sm:w-[270px]"
              />

              {/* Inner glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[165px] w-[165px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFE1A0]/65 blur-[25px] sm:h-[200px] sm:w-[200px]"
              />

              {/* Soft circular halo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[175px] w-[175px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#EBC47B]/35 bg-gradient-to-br from-[#FFF1CC]/60 via-[#F8DBA0]/25 to-transparent sm:h-[210px] sm:w-[210px]"
              />

              {/* Ground shadow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-2 h-[22px] w-[130px] rounded-full bg-[#A9794A]/15 blur-xl"
              />

              {/* Original Maya mascot */}
              <img
                src="/images/mascot/maya-welcome.png"
                alt="Maya, ang mascot ng ALIS'TO"
                className="relative z-10 h-full w-auto max-w-full object-contain drop-shadow-[0_12px_16px_rgba(73,61,80,0.15)]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* =====================================
          FEATURES SECTION
      ===================================== */}
      <section className="border-t border-[#F0E6D9] bg-[#FFFCF7] px-5 pb-7 pt-7 sm:px-9 sm:pb-9 sm:pt-9 lg:px-11">
        <div className="mb-5">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A07854] sm:text-[11px]">
            Kilalanin ang ALIS'TO
          </p>

          <h2 className="font-display text-[21px] font-extrabold leading-tight tracking-tight text-[#493D50] sm:text-[25px]">
            Ano ang Magagawa Mo sa ALIS'TO?
          </h2>

          <p className="mt-2 max-w-[520px] text-[12px] leading-relaxed text-[#795D44] sm:text-[13px]">
            Mag-ulat ng problema, humingi ng tulong, at
            subaybayan ang iyong mga ulat.
          </p>
        </div>

        {/* =====================================
            UPDATED NEUTRAL FEATURE CARDS
        ===================================== */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:gap-4">
          {features.map((feature) => {
            const Icon = feature.Icon;

            return (
              <article
                key={feature.title}
                className="rounded-[18px] border border-[#E5D9C9] bg-white p-4 sm:p-5"
              >
                <div className="flex items-center gap-4 lg:gap-3">
                  {/* Warm sand icon container */}
                  <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[15px] bg-[#F4E8D8] sm:h-[72px] sm:w-[72px] lg:h-[64px] lg:w-[64px]">
                    <Icon />
                  </div>

                  {/* Feature text */}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[15px] font-bold leading-snug text-[#493D50] sm:text-[16px]">
                      {feature.title}
                    </h3>

                    <p className="mt-1.5 text-[12px] leading-[1.6] text-[#795D44] sm:text-[13px]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* =====================================
            CONTINUE BUTTON
        ===================================== */}
        <div className="mt-7 flex flex-col items-center justify-between gap-4 border-t border-[#EDE2D3] pt-6 sm:flex-row">
          <p className="text-center text-[12px] leading-relaxed text-[#795D44] sm:text-left sm:text-[13px]">
            Handa ka na bang simulan ang iyong
            paglalakbay kasama ang ALIS'TO?
          </p>

          <button
            type="button"
            onClick={onNext}
            className="group flex min-h-[52px] w-full shrink-0 items-center justify-center gap-3 rounded-[14px] bg-[#493D50] px-7 py-3 text-[14px] font-bold text-white shadow-[0_5px_12px_rgba(73,61,80,0.18)] transition-colors duration-200 hover:bg-[#5A4A63] active:scale-[0.98] sm:w-auto"
          >
            Magsimula na

            <ArrowRight
              size={18}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </button>
        </div>
      </section>
    </div>
  );
}
