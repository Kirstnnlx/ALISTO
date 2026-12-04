import { useId } from "react";
import { ArrowRight } from "lucide-react";

type OnboardingStep1WelcomeProps = {
  farmerName?: string | null;
  onNext: () => void;
};

/* =========================================
   AGRICULTURAL SVG ILLUSTRATIONS

   Bright natural colors
   Detailed shapes and realistic shading
   Transparent backgrounds
========================================= */

function PestIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-[84px] w-[84px] sm:h-[100px] sm:w-[100px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-leaf`}
          x1="18"
          y1="15"
          x2="95"
          y2="105"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D0F36B" />
          <stop offset=".35" stopColor="#86C83D" />
          <stop offset=".7" stopColor="#469B35" />
          <stop offset="1" stopColor="#23743B" />
        </linearGradient>

        <linearGradient
          id={`${id}-leaf-light`}
          x1="20"
          y1="20"
          x2="85"
          y2="85"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#E1F6A6" />
          <stop offset="1" stopColor="#76B83A" />
        </linearGradient>

        <radialGradient id={`${id}-body`} cx=".3" cy=".2" r=".9">
          <stop stopColor="#E2F58B" />
          <stop offset=".45" stopColor="#A8D84A" />
          <stop offset=".8" stopColor="#65A72C" />
          <stop offset="1" stopColor="#3C7622" />
        </radialGradient>

        <radialGradient id={`${id}-head`} cx=".3" cy=".2" r=".85">
          <stop stopColor="#E6C06A" />
          <stop offset=".5" stopColor="#BA7932" />
          <stop offset="1" stopColor="#78451F" />
        </radialGradient>

        <linearGradient
          id={`${id}-stem`}
          x1="14"
          y1="100"
          x2="86"
          y2="18"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#357A29" />
          <stop offset="1" stopColor="#A7D84F" />
        </linearGradient>

        <mask id={`${id}-damage`}>
          <rect width="120" height="120" fill="white" />

          <circle cx="30" cy="49" r="5" fill="black" />
          <circle cx="79" cy="29" r="5.5" fill="black" />

          <path d="M97 49Q82 47 87 60Q91 67 100 62Z" fill="black" />
        </mask>
      </defs>

      {/* Natural leaf silhouette */}

      <path
        d="M20 97
           C8 76 13 48 36 27
           C54 11 80 9 105 9
           C106 39 97 64 78 81
           C61 97 39 103 20 97Z"
        fill={`url(#${id}-leaf)`}
        stroke="#387D2E"
        strokeWidth="1.5"
        mask={`url(#${id}-damage)`}
      />

      {/* Sunlit portion of leaf */}

      <path
        d="M20 97
           C12 67 32 34 105 9
           C76 39 46 74 20 97Z"
        fill={`url(#${id}-leaf-light)`}
        opacity=".5"
        mask={`url(#${id}-damage)`}
      />

      {/* Main vein and stem */}

      <path
        d="M11 111C39 77 73 38 103 11"
        stroke={`url(#${id}-stem)`}
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Secondary veins */}

      <g
        stroke="#DDF4A6"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity=".85"
        mask={`url(#${id}-damage)`}
      >
        <path d="M30 86L20 63" />
        <path d="M43 71L35 41" />
        <path d="M57 54L54 25" />
        <path d="M72 39L75 17" />
        <path d="M31 86L57 87" />
        <path d="M44 70L76 67" />
        <path d="M58 53L90 46" />
        <path d="M72 37L97 28" />
      </g>

      {/* Fine leaf veins */}

      <g stroke="#F0F9C7" strokeWidth=".8" opacity=".45">
        <path d="M36 54L24 47M37 59L26 55" />
        <path d="M55 34L46 29M56 40L46 37" />
        <path d="M65 69L68 79M72 68L78 74" />
        <path d="M82 47L88 54" />
      </g>

      {/* Caterpillar legs */}

      <g stroke="#73552A" strokeWidth="3" strokeLinecap="round">
        <path d="M38 83L32 91" />
        <path d="M50 88L45 97" />
        <path d="M65 87L65 96" />
        <path d="M78 79L82 88" />
        <path d="M89 65L95 70" />
      </g>

      {/* Caterpillar body segments */}

      <g fill={`url(#${id}-body)`} stroke="#51882C" strokeWidth="1.2">
        <ellipse cx="36" cy="75" rx="12" ry="13" />
        <ellipse cx="48" cy="81" rx="14" ry="15" />
        <ellipse cx="62" cy="80" rx="15" ry="16" />
        <ellipse cx="76" cy="71" rx="15" ry="16" />
        <ellipse cx="85" cy="57" rx="14" ry="16" />
      </g>

      {/* Caterpillar natural markings */}

      <g fill="#3E792C">
        <circle cx="33" cy="76" r="2.2" />
        <circle cx="45" cy="83" r="2.5" />
        <circle cx="59" cy="82" r="2.6" />
        <circle cx="73" cy="74" r="2.5" />
        <circle cx="82" cy="60" r="2.4" />
      </g>

      {/* Segment highlights */}

      <g stroke="#EDF9B5" strokeWidth="2.2" strokeLinecap="round" opacity=".9">
        <path d="M30 69Q35 65 40 69" />
        <path d="M40 73Q46 69 51 73" />
        <path d="M54 70Q60 66 65 70" />
        <path d="M68 62Q74 58 79 61" />
        <path d="M79 48Q84 44 89 48" />
      </g>

      {/* Caterpillar head */}

      <ellipse
        cx="94"
        cy="44"
        rx="12"
        ry="14"
        transform="rotate(28 94 44)"
        fill={`url(#${id}-head)`}
        stroke="#895725"
        strokeWidth="1.2"
      />

      <circle cx="98" cy="40" r="2.3" fill="#38291D" />
      <circle cx="98.7" cy="39.2" r=".8" fill="#FFFFFF" />

      {/* Antennae */}

      <path
        d="M94 32Q93 24 96 21M102 35Q110 29 109 25"
        stroke="#805429"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AssistanceIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-[84px] w-[84px] sm:h-[100px] sm:w-[100px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-skin`}
          x1="20"
          y1="45"
          x2="85"
          y2="110"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFE0B4" />
          <stop offset=".4" stopColor="#EDB77C" />
          <stop offset=".75" stopColor="#CE8B53" />
          <stop offset="1" stopColor="#AA663B" />
        </linearGradient>

        <linearGradient
          id={`${id}-skin-light`}
          x1="35"
          y1="50"
          x2="70"
          y2="97"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFE9CA" />
          <stop offset=".5" stopColor="#F0BD8A" />
          <stop offset="1" stopColor="#C98A56" />
        </linearGradient>

        <linearGradient
          id={`${id}-leaf`}
          x1="30"
          y1="9"
          x2="90"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#C8F36B" />
          <stop offset=".45" stopColor="#75BF39" />
          <stop offset="1" stopColor="#278442" />
        </linearGradient>

        <radialGradient id={`${id}-soil`} cx=".4" cy=".1" r="1">
          <stop stopColor="#B78B54" />
          <stop offset=".6" stopColor="#8C5D37" />
          <stop offset="1" stopColor="#5F3D28" />
        </radialGradient>

        <linearGradient
          id={`${id}-sleeve`}
          x1="0"
          y1="70"
          x2="45"
          y2="110"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#97BFE0" />
          <stop offset=".5" stopColor="#5187B7" />
          <stop offset="1" stopColor="#315B87" />
        </linearGradient>

        <linearGradient
          id={`${id}-sleeve-right`}
          x1="80"
          y1="70"
          x2="115"
          y2="110"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#F6B56D" />
          <stop offset=".5" stopColor="#D98245" />
          <stop offset="1" stopColor="#A95332" />
        </linearGradient>
      </defs>

      {/* Young plant stem */}

      <path
        d="M60 76C56 55 65 32 61 15"
        stroke="#418B36"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      <path
        d="M60 66L38 38M61 48L84 25"
        stroke="#509B3B"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Left leaf */}

      <path
        d="M57 49
           C33 53 18 39 17 17
           C42 17 60 27 57 49Z"
        fill={`url(#${id}-leaf)`}
        stroke="#398B32"
        strokeWidth="1.2"
      />

      <path
        d="M19 19L57 49M35 33L32 23M43 39L30 42"
        stroke="#D7F0A5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* Right leaf */}

      <path
        d="M64 35
           C64 15 81 7 105 8
           C102 31 85 44 64 35Z"
        fill={`url(#${id}-leaf)`}
        stroke="#398B32"
        strokeWidth="1.2"
      />

      <path
        d="M65 35L103 10M83 23L81 14M83 23L94 25"
        stroke="#D7F0A5"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* New upper leaf */}

      <path
        d="M61 24
           C48 20 47 8 55 2
           C68 6 72 16 61 24Z"
        fill="#A7D94D"
        stroke="#5A9B35"
      />

      <path d="M61 24L56 5" stroke="#E5F5B9" strokeWidth="1.4" />

      {/* Soil held by hands */}

      <path
        d="M28 79
           Q30 63 44 62
           Q49 56 57 62
           Q66 54 74 63
           Q89 62 94 79
           L81 95H40Z"
        fill={`url(#${id}-soil)`}
        stroke="#805330"
        strokeWidth="1.4"
      />

      {/* Soil texture */}

      <g fill="#D1A26E">
        <ellipse cx="43" cy="72" rx="3" ry="2" />
        <ellipse cx="55" cy="67" rx="2.8" ry="1.8" />
        <ellipse cx="71" cy="74" rx="3.5" ry="2" />
        <ellipse cx="80" cy="69" rx="2.5" ry="1.5" />
        <ellipse cx="52" cy="79" rx="2" ry="1.8" />
      </g>

      {/* Left supporting hand */}

      <path
        d="M8 81
           L17 65
           Q20 59 25 62
           L32 73
           L43 79
           L55 82
           Q61 85 57 91
           L43 98
           Q34 102 27 96
           L8 81Z"
        fill={`url(#${id}-skin)`}
        stroke="#B67E50"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Right supporting hand */}

      <path
        d="M112 81
           L103 65
           Q100 59 95 62
           L88 73
           L77 79
           L65 82
           Q59 85 63 91
           L77 98
           Q86 102 93 96
           L112 81Z"
        fill={`url(#${id}-skin)`}
        stroke="#B67E50"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Upper fingers */}

      <path
        d="M22 70Q25 66 29 71
           L37 80L51 86
           Q56 90 51 94
           L36 88L26 80Z"
        fill={`url(#${id}-skin-light)`}
        stroke="#BC8559"
        strokeWidth="1.1"
      />

      <path
        d="M98 70Q95 66 91 71
           L83 80L69 86
           Q64 90 69 94
           L84 88L94 80Z"
        fill={`url(#${id}-skin-light)`}
        stroke="#BC8559"
        strokeWidth="1.1"
      />

      {/* Palm contours */}

      <g stroke="#AE754D" strokeWidth="1.2" strokeLinecap="round">
        <path d="M25 82L37 92" />
        <path d="M31 79L44 89" />
        <path d="M95 82L83 92" />
        <path d="M89 79L76 89" />
      </g>

      {/* Left sleeve */}

      <path
        d="M2 78L13 72L34 101L20 114L2 98Z"
        fill={`url(#${id}-sleeve)`}
        stroke="#3D6F99"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Right sleeve */}

      <path
        d="M118 78L107 72L86 101L100 114L118 98Z"
        fill={`url(#${id}-sleeve-right)`}
        stroke="#AC6037"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Fabric details */}

      <path
        d="M13 78L30 100M7 87L21 105"
        stroke="#B2D1E9"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".75"
      />

      <path
        d="M107 78L90 100M113 87L99 105"
        stroke="#FFD1A0"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity=".75"
      />
    </svg>
  );
}

function TrackingIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-[84px] w-[84px] sm:h-[100px] sm:w-[100px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-wood`}
          x1="15"
          y1="10"
          x2="100"
          y2="115"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#E8C28B" />
          <stop offset=".4" stopColor="#C89B62" />
          <stop offset="1" stopColor="#916238" />
        </linearGradient>

        <linearGradient
          id={`${id}-paper`}
          x1="20"
          y1="20"
          x2="95"
          y2="107"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFFFFF" />
          <stop offset=".8" stopColor="#FFFCF1" />
          <stop offset="1" stopColor="#E8E1D3" />
        </linearGradient>

        <linearGradient
          id={`${id}-metal`}
          x1="43"
          y1="3"
          x2="80"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#F1F5F7" />
          <stop offset=".35" stopColor="#BBC9D0" />
          <stop offset=".7" stopColor="#8E9DA5" />
          <stop offset="1" stopColor="#5E717D" />
        </linearGradient>

        <linearGradient
          id={`${id}-green`}
          x1="30"
          y1="40"
          x2="45"
          y2="85"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#A9DF64" />
          <stop offset=".5" stopColor="#63B444" />
          <stop offset="1" stopColor="#36843A" />
        </linearGradient>

        <linearGradient
          id={`${id}-gold`}
          x1="80"
          y1="43"
          x2="108"
          y2="95"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFDE6C" />
          <stop offset=".5" stopColor="#F4B83E" />
          <stop offset="1" stopColor="#CE8525" />
        </linearGradient>
      </defs>

      <g transform="rotate(-7 53 61)">
        {/* Wooden clipboard */}

        <rect
          x="13"
          y="12"
          width="83"
          height="101"
          rx="8"
          fill={`url(#${id}-wood)`}
          stroke="#996A3D"
          strokeWidth="1.5"
        />

        {/* Board edge */}

        <path
          d="M19 22V102Q19 107 25 107H86"
          stroke="#F3D4A6"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity=".75"
        />

        {/* Wooden grain */}

        <g stroke="#A77746" strokeWidth=".8" opacity=".35">
          <path d="M17 35V86" />
          <path d="M91 24V99" />
          <path d="M27 109H79" />
        </g>

        {/* Paper */}

        <rect
          x="22"
          y="23"
          width="65"
          height="80"
          rx="3"
          fill={`url(#${id}-paper)`}
          stroke="#DED7C9"
        />

        {/* Folded paper corner */}

        <path d="M75 103L87 91H75Z" fill="#DDD8CC" />

        {/* Metal clip */}

        <path
          d="M39 17V11
             Q39 5 45 5
             H64
             Q70 5 70 11
             V17H78V29H31V17Z"
          fill={`url(#${id}-metal)`}
          stroke="#81939D"
          strokeWidth="1.3"
        />

        <rect x="46" y="10" width="17" height="5" rx="2" fill="#657783" />

        <path
          d="M35 20H74"
          stroke="#EFF4F6"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Report heading */}

        <rect x="30" y="35" width="43" height="4" rx="2" fill="#526D7B" />

        {/* First completed task */}

        <rect
          x="30"
          y="46"
          width="15"
          height="15"
          rx="4"
          fill={`url(#${id}-green)`}
        />

        <path
          d="M33 53L37 57L42 50"
          stroke="white"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M52 49H78M52 56H70"
          stroke="#8D999B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Second completed task */}

        <rect
          x="30"
          y="67"
          width="15"
          height="15"
          rx="4"
          fill={`url(#${id}-green)`}
        />

        <path
          d="M33 74L37 78L42 71"
          stroke="white"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <path
          d="M52 70H78M52 77H68"
          stroke="#8D999B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Pending task */}

        <rect x="30" y="88" width="15" height="9" rx="2" fill="#F5B94E" />

        <path
          d="M52 90H69M52 96H64"
          stroke="#A0A6A5"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>

      {/* Report status clock */}

      <circle
        cx="91"
        cy="87"
        r="23"
        fill={`url(#${id}-gold)`}
        stroke="#C88B2E"
        strokeWidth="1.6"
      />

      <circle
        cx="91"
        cy="87"
        r="18"
        fill="#FFFDF4"
        stroke="#E4A63D"
        strokeWidth="1.2"
      />

      {/* Clock markings */}

      <g stroke="#C99544" strokeWidth="1.4" strokeLinecap="round">
        <path d="M91 72V75" />
        <path d="M91 99V102" />
        <path d="M76 87H79" />
        <path d="M103 87H106" />
      </g>

      {/* Clock hands */}

      <path
        d="M91 77V87L98 92"
        stroke="#795D3F"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <circle cx="91" cy="87" r="2.8" fill="#A97531" />

      {/* Clock reflection */}

      <path
        d="M74 75Q83 65 94 67"
        stroke="#FFF5CB"
        strokeWidth="2.2"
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
      "Iulat ang problema sa iyong pananim, kahit hindi mo pa alam ang sanhi.",
    Icon: PestIllustration,
  },
  {
    title: "Humingi ng Tulong",
    description: "Makipag-ugnayan sa tanggapan ng agrikultura.",
    Icon: AssistanceIllustration,
  },
  {
    title: "Subaybayan ang Ulat",
    description: "Tingnan ang mga update at tugon sa iyong ulat.",
    Icon: TrackingIllustration,
  },
];

/* =========================================
   ONBOARDING STEP 1 — WELCOME
========================================= */

export default function OnboardingStep1Welcome({
  farmerName,
  onNext,
}: OnboardingStep1WelcomeProps) {
  const displayName = farmerName?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  return (
    <div className="relative overflow-hidden rounded-[20px] border border-[#E5D9CE] bg-white shadow-[0_8px_30px_rgba(73,61,80,0.07)]">
      {/* =====================================
          WELCOME HERO
          Original Maya layout retained
      ===================================== */}

      <section className="relative px-5 pb-6 pt-6 sm:px-8 sm:py-8 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:gap-8">
          {/* Greeting */}

          <div className="min-w-0">
            <h1 className="font-display text-[clamp(30px,7vw,44px)] font-extrabold leading-[1.12] tracking-tight text-alisto-primary">
              Kumusta,{" "}
              <span className="break-words text-[#607F14]">{firstName}</span>!
            </h1>

            {/* Welcome description */}

            <p className="mt-3 max-w-[490px] text-[13px] leading-[1.75] text-alisto-earth sm:text-[15px]">
              Ang <strong>ALIS'TO</strong> ay katuwang mo sa pangangalaga ng
              iyong sakahan. Mag-ulat ng problema sa pananim, humingi ng tulong,
              at subaybayan ang iyong mga ulat.
            </p>
          </div>

          {/* =====================================
              ORIGINAL MAYA MASCOT SECTION
          ===================================== */}

          <div className="relative flex flex-col items-center justify-center pt-3 lg:pt-0">
            {/* Original Maya speech bubble */}

            <div className="relative z-20 w-full max-w-[310px] rounded-[18px] border border-[#EBD8BA] bg-[#FFFBF4] px-4 py-3 text-center shadow-[0_6px_20px_rgba(73,61,80,0.06)]">
              <p className="text-[12px] font-semibold leading-[1.65] text-[#493D50] sm:text-[13px]">
                Ako si{" "}
                <strong className="font-extrabold text-[#607F14]">Maya</strong>!
                Narito ako para gabayan ka sa pagsisimula mo sa ALIS'TO.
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

              {/* Original circular halo */}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 h-[175px] w-[175px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#EBC47B]/35 bg-gradient-to-br from-[#FFF1CC]/60 via-[#F8DBA0]/25 to-transparent sm:h-[210px] sm:w-[210px]"
              />

              {/* Soft ground shadow */}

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
      </section>

      {/* =====================================
          FEATURES SECTION
      ===================================== */}

      <section className="border-t border-[#EDE5DE] px-5 pb-5 pt-5 sm:px-8 sm:py-7 lg:px-10">
        {/* Section heading */}

        <div className="mb-3 sm:mb-5">
          <h2 className="font-display text-[20px] font-extrabold leading-tight tracking-tight text-alisto-primary sm:text-[24px]">
            Ano ang Magagawa Mo sa ALIS'TO?
          </h2>

          <p className="mt-1.5 text-[12px] leading-relaxed text-alisto-earth sm:text-[13px]">
            Tulong para sa iyong sakahan, sa ilang pindot lang.
          </p>
        </div>

        {/* Feature illustrations */}

        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3 lg:gap-4">
          {features.map((feature) => {
            const Icon = feature.Icon;

            return (
              <article
                key={feature.title}
                className="rounded-[14px] border border-[#E9E2DA] bg-white px-3 py-3 sm:px-4 sm:py-4"
              >
                <div className="flex items-center gap-3 sm:gap-4 lg:flex-col lg:items-center lg:gap-3">
                  {/* Colored SVG illustration
                      No background or icon box */}

                  <div className="flex shrink-0 items-center justify-center">
                    <Icon />
                  </div>

                  {/* Feature description */}

                  <div className="min-w-0 flex-1 lg:text-center">
                    <h3 className="font-display text-[14px] font-bold leading-snug text-alisto-primary sm:text-[16px]">
                      {feature.title}
                    </h3>

                    <p className="mt-1.5 text-[12px] leading-relaxed text-alisto-earth sm:text-[13px]">
                      {feature.description}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* =====================================
          PRIMARY ACTION
      ===================================== */}

      <div className="flex justify-end border-t border-[#EDE5DE] px-5 py-4 sm:px-8 sm:py-5 lg:px-10">
        <button
          type="button"
          onClick={onNext}
          className="group inline-flex min-h-[48px] w-full items-center justify-center gap-3 rounded-[10px] bg-alisto-primary px-6 py-3 font-sans text-sm font-bold text-white transition-colors duration-200 hover:bg-alisto-plum active:scale-[0.99] sm:w-auto sm:min-w-[200px]"
        >
          Magsimula na
          <ArrowRight
            size={17}
            strokeWidth={1.8}
            className="transition-transform duration-200 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}
