import { useId, useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  Loader2,
} from "lucide-react";

type OnboardingStep4ReadyProps = {
  farmerName?: string | null;
  barangay?: string | null;
  crops?: string[];
  onBack: () => void;
  onFinish: () => Promise<void>;
};

/* =========================================
   REALISTIC FARM SVG ILLUSTRATION

   Bright natural colors
   Detailed shading
   Transparent background
========================================= */

function FarmIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-[88px] w-[88px] shrink-0 sm:h-[110px] sm:w-[110px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-field`}
          x1="15"
          y1="45"
          x2="100"
          y2="105"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#C1E878" />
          <stop offset=".45" stopColor="#85BF42" />
          <stop offset="1" stopColor="#398235" />
        </linearGradient>

        <linearGradient
          id={`${id}-roof`}
          x1="30"
          y1="20"
          x2="88"
          y2="65"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFC17E" />
          <stop offset=".45" stopColor="#DB8548" />
          <stop offset="1" stopColor="#AB5032" />
        </linearGradient>

        <linearGradient
          id={`${id}-wall`}
          x1="35"
          y1="43"
          x2="78"
          y2="90"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFF4D4" />
          <stop offset=".65" stopColor="#E9CE9A" />
          <stop offset="1" stopColor="#C7A270" />
        </linearGradient>

        <linearGradient
          id={`${id}-soil`}
          x1="18"
          y1="70"
          x2="96"
          y2="115"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D6AF78" />
          <stop offset=".55" stopColor="#AD7D49" />
          <stop offset="1" stopColor="#795032" />
        </linearGradient>

        <linearGradient id={`${id}-leaf`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#C1EA64" />
          <stop offset=".5" stopColor="#78BD3D" />
          <stop offset="1" stopColor="#287E38" />
        </linearGradient>

        <linearGradient id={`${id}-glass`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#E5F8FF" />
          <stop offset=".5" stopColor="#9AD4E8" />
          <stop offset="1" stopColor="#5899B4" />
        </linearGradient>

        <radialGradient id={`${id}-sun`} cx=".3" cy=".3" r=".8">
          <stop stopColor="#FFF1A3" />
          <stop offset=".55" stopColor="#FFD557" />
          <stop offset="1" stopColor="#F0A82F" />
        </radialGradient>
      </defs>

      {/* Golden sun */}

      <circle
        cx="96"
        cy="21"
        r="14"
        fill={`url(#${id}-sun)`}
        stroke="#E8B33C"
      />

      {/* Sun highlights */}

      <path
        d="M87 17Q89 11 96 11"
        stroke="#FFF6BC"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Rolling green fields */}

      <path
        d="M5 75
           C22 45 43 44 62 65
           C80 40 105 49 115 73
           L115 97H5Z"
        fill={`url(#${id}-field)`}
        stroke="#6BA342"
        strokeWidth="1.2"
      />

      {/* Hillside highlights */}

      <path
        d="M9 72Q32 48 56 66
           M65 62Q88 46 111 69"
        stroke="#D4EFA2"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".8"
      />

      {/* Cultivated farmland */}

      <path
        d="M5 88L57 65L115 87
           L109 111H12Z"
        fill={`url(#${id}-soil)`}
        stroke="#A97B47"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Farmland rows */}

      <g stroke="#E8C38D" strokeWidth="5" strokeLinecap="round">
        <path d="M14 106L52 75" />
        <path d="M37 109L57 78" />
        <path d="M64 109L64 79" />
        <path d="M90 108L73 78" />
        <path d="M108 101L82 78" />
      </g>

      {/* Green crop rows */}

      <g stroke="#6AA33D" strokeWidth="3" strokeLinecap="round">
        <path d="M24 105L54 80" />
        <path d="M49 108L60 81" />
        <path d="M77 108L68 81" />
        <path d="M102 105L78 80" />
      </g>

      {/* Farmhouse side wall */}

      <path
        d="M75 44L91 52V83L75 90Z"
        fill="#C7A270"
        stroke="#A88451"
        strokeWidth="1.2"
      />

      {/* Farmhouse front wall */}

      <rect
        x="28"
        y="43"
        width="47"
        height="47"
        rx="2"
        fill={`url(#${id}-wall)`}
        stroke="#BC9762"
        strokeWidth="1.3"
      />

      {/* Wooden wall details */}

      <g stroke="#C9AC7A" strokeWidth="1" opacity=".6">
        <path d="M30 55H73" />
        <path d="M30 63H73" />
        <path d="M30 71H73" />
        <path d="M30 79H73" />
      </g>

      {/* Side roof */}

      <path
        d="M51 18L69 21L99 50L84 54Z"
        fill="#B96839"
        stroke="#9D502D"
        strokeWidth="1.3"
      />

      {/* Main farmhouse roof */}

      <path
        d="M20 46L51 18L84 46L76 53
           L51 30L28 53Z"
        fill={`url(#${id}-roof)`}
        stroke="#B45D37"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Roof details */}

      <g stroke="#F9BF88" strokeWidth="1.4" opacity=".85">
        <path d="M28 43L51 23L76 45" />
        <path d="M34 43L51 29L70 45" />
      </g>

      {/* Door */}

      <rect
        x="46"
        y="65"
        width="17"
        height="25"
        rx="1.5"
        fill="#93613A"
        stroke="#77502F"
      />

      <path d="M51 68V87M57 68V87" stroke="#BC8D5D" strokeWidth="1.2" />

      <circle cx="59" cy="79" r="1.6" fill="#F4CF75" />

      {/* Window */}

      <rect
        x="32"
        y="55"
        width="11"
        height="13"
        rx="1"
        fill={`url(#${id}-glass)`}
        stroke="#A47C4C"
        strokeWidth="1.5"
      />

      <path d="M37.5 55V68M32 61.5H43" stroke="#FFF1CF" strokeWidth="1.2" />

      {/* Side window */}

      <path
        d="M80 61L87 57V69L80 73Z"
        fill={`url(#${id}-glass)`}
        stroke="#A47C4C"
        strokeWidth="1.2"
      />

      {/* Small farmhouse step */}

      <path d="M43 90H66L70 95H39Z" fill="#B0A99A" stroke="#918778" />

      {/* Left and right crops */}

      {[14, 101].map((x) => (
        <g key={x}>
          <path
            d={`M${x} 91V60`}
            stroke="#3E8133"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <path
            d={`M${x} 76
                C${x - 15} 77 ${x - 15} 62 ${x - 14} 59
                C${x - 3} 59 ${x + 2} 68 ${x} 76Z`}
            fill={`url(#${id}-leaf)`}
            stroke="#4D9237"
          />

          <path
            d={`M${x} 68
                C${x - 1} 54 ${x + 10} 50 ${x + 14} 52
                C${x + 13} 63 ${x + 7} 70 ${x} 68Z`}
            fill={`url(#${id}-leaf)`}
            stroke="#4D9237"
          />

          <path
            d={`M${x - 12} 61L${x} 76
                M${x} 68L${x + 12} 54`}
            stroke="#D9EEAA"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}

/* =========================================
   SMALL CROP ILLUSTRATION
========================================= */

function CropIllustration() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 21V8"
        stroke="#438536"
        strokeWidth="2"
        strokeLinecap="round"
      />

      <path
        d="M12 15C5 15 2 11 3 5
           C10 5 13 9 12 15Z"
        fill="#9CD650"
        stroke="#639B35"
        strokeWidth="1"
      />

      <path
        d="M12 11C12 4 17 2 22 2
           C22 8 17 12 12 11Z"
        fill="#56A63D"
        stroke="#378334"
        strokeWidth="1"
      />

      <path d="M4 6L12 15M12 11L21 3" stroke="#DAF2B0" strokeWidth="1" />

      <path
        d="M7 21H17"
        stroke="#B7854C"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* =========================================
   ONBOARDING STEP 4 — READY
========================================= */

export default function OnboardingStep4Ready({
  farmerName,
  barangay,
  crops = [],
  onBack,
  onFinish,
}: OnboardingStep4ReadyProps) {
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const displayName = farmerName?.trim() || "Magsasaka";

  const firstName = displayName.split(/\s+/)[0];

  /* =========================================
     COMPLETE ONBOARDING

     Existing functionality retained.
  ========================================= */

  async function handleCompleteClick() {
    if (submitting) return;

    setError(null);
    setSubmitting(true);

    try {
      await onFinish();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Hindi nakumpleto ang iyong rehistrasyon. Subukan muli.",
      );

      setSubmitting(false);
    }
  }

  /* =========================================
     MAIN INTERFACE
  ========================================= */

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-[#E5D9CE] bg-white shadow-[0_8px_30px_rgba(73,61,80,0.07)]">
      {/* =====================================
          COMPLETION CONTENT
      ===================================== */}

      <section className="px-5 pb-6 pt-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
          {/* =================================
              COMPLETION HEADING
          ================================= */}

          <div className="min-w-0">
            {/* Completion indicator */}

            <div className="mb-3 flex items-center gap-2 text-alisto-green">
              <CheckCircle2
                size={18}
                strokeWidth={2}
                className="shrink-0"
                aria-hidden="true"
              />

              <span className="text-[12px] font-semibold sm:text-[13px]">
                Kumpleto na ang iyong impormasyon
              </span>
            </div>

            {/* Personalized greeting */}

            <h1 className="font-display text-[clamp(28px,6.5vw,40px)] font-extrabold leading-[1.15] tracking-tight text-alisto-primary">
              Handa ka na,{" "}
              <span className="break-words text-[#607F14]">{firstName}</span>!
            </h1>

            <p className="mt-3 max-w-[490px] text-[13px] leading-[1.75] text-alisto-earth sm:text-[15px]">
              Maaari mo nang gamitin ang ALIS'TO para mag-ulat, humingi ng
              tulong, at subaybayan ang iyong mga ulat.
            </p>

            {/* =================================
                REGISTERED FARM SUMMARY
            ================================= */}

            <article className="mt-6 rounded-[14px] border border-[#E9E2DA] bg-white px-3.5 py-4 sm:p-5">
              <div className="flex items-center gap-3 sm:gap-4">
                {/* Colored SVG without background */}

                <div className="flex shrink-0 items-center justify-center">
                  <FarmIllustration />
                </div>

                {/* Registered farm details */}

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[16px] font-bold leading-snug text-alisto-primary sm:text-[18px]">
                    Iyong Sakahan
                  </h2>

                  <p className="mt-1.5 break-words text-[12px] leading-relaxed text-alisto-earth sm:text-[13px]">
                    {barangay
                      ? `Brgy. ${barangay}, Batangas City`
                      : "Batangas City"}
                  </p>

                  {/* Registered crops */}

                  {crops.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {crops.map((crop) => (
                        <span
                          key={crop}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-[#CBDAB7] bg-[#F0F5E8] px-2.5 py-1.5 text-[11px] font-medium text-alisto-green"
                        >
                          <CropIllustration />

                          <span className="break-words capitalize">{crop}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>
          </div>

          {/* =====================================
              ORIGINAL MAYA MASCOT SECTION

              Original layout, size, speech bubble,
              golden aura, and shadow retained.
          ===================================== */}

          <div className="relative flex flex-col items-center justify-center">
            {/* Maya speech bubble */}

            <div className="relative z-20 w-full max-w-[310px] rounded-[18px] border border-[#EBD8BA] bg-[#FFFBF4] px-4 py-3 text-center shadow-[0_6px_20px_rgba(73,61,80,0.06)]">
              <p className="text-[12px] font-semibold leading-[1.65] text-[#493D50] sm:text-[13px]">
                Magtulungan tayo para sa mas masaganang ani,{" "}
                <strong className="font-extrabold text-[#607F14]">
                  {firstName}
                </strong>
                !
              </p>

              {/* Speech bubble pointer */}

              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-[#EBD8BA] bg-[#FFFBF4]"
              />
            </div>

            {/* Maya and original golden aura */}

            <div className="relative mt-4 flex h-[205px] w-full items-center justify-center sm:h-[235px] lg:h-[260px]">
              {/* Outer golden glow */}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F8C96A]/35 blur-[45px] sm:h-[270px] sm:w-[270px]"
              />

              {/* Inner warm glow */}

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
                alt="Maya, masayang bumabati sa magsasaka"
                className="relative z-10 h-full w-auto max-w-full object-contain drop-shadow-[0_12px_16px_rgba(73,61,80,0.15)]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================
          ERROR MESSAGE
      ===================================== */}

      {error && (
        <div className="px-5 pb-4 sm:px-8 lg:px-10">
          <div
            role="alert"
            className="flex items-start gap-2 rounded-[9px] border border-red-200 bg-red-50 px-3.5 py-3 text-[12px] font-medium leading-relaxed text-alisto-danger sm:text-[13px]"
          >
            <CircleAlert
              size={17}
              className="mt-0.5 shrink-0"
              aria-hidden="true"
            />

            <span>{error}</span>
          </div>
        </div>
      )}

      {/* =====================================
          BOTTOM NAVIGATION
      ===================================== */}

      <footer className="border-t border-[#EDE5DE] px-5 py-4 sm:px-8 sm:py-5 lg:px-10">
        <div className="flex flex-col-reverse items-center justify-between gap-2 sm:flex-row">
          {/* Return to tutorial */}

          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[9px] px-4 py-2.5 text-[13px] font-semibold text-alisto-earth transition-colors hover:bg-[#F7F3EE] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
            Bumalik sa Gabay
          </button>

          {/* Finish onboarding */}

          <button
            type="button"
            onClick={handleCompleteClick}
            disabled={submitting}
            className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[10px] bg-alisto-primary px-6 py-3 font-sans text-[14px] font-bold text-white transition-colors hover:bg-alisto-plum active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-[220px]"
          >
            {submitting ? (
              <>
                <Loader2
                  size={17}
                  strokeWidth={1.8}
                  className="shrink-0 animate-spin"
                  aria-hidden="true"
                />

                <span>Kinukumpleto ang Rehistrasyon...</span>
              </>
            ) : (
              <>
                <span>Pumunta sa Home</span>

                <ArrowRight
                  size={17}
                  strokeWidth={1.8}
                  className="transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
