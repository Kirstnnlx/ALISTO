type DashboardIllustrationProps = {
  name: "crop-problem" | "farm-help" | "empty-reports";
  className?: string;
};

export default function DashboardIllustration({
  name,
  className = "h-14 w-14",
}: DashboardIllustrationProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 84 84"
      fill="none"
      className={className}
    >
      {/* CROP PROBLEM */}

      {name === "crop-problem" && (
        <>
          {/* Ground shadow */}
          <ellipse
            cx="42"
            cy="76"
            rx="27"
            ry="4"
            fill="#29202D"
            opacity=".22"
          />

          {/* Main stem */}
          <path
            d="M41 63Q45 40 40 16"
            stroke="#427D38"
            strokeWidth="4.5"
            strokeLinecap="round"
          />

          {/* Left green leaf */}
          <path
            d="M41 39Q13 41 9 12Q35 10 42 32Z"
            fill="#86C64D"
            stroke="#3D7935"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          <path
            d="M40 33Q23 21 13 16M27 24L24 33M20 20L29 17"
            stroke="#C6E78D"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Right healthy leaf */}
          <path
            d="M42 33Q43 7 73 8Q75 34 44 42Z"
            fill="#4FA75A"
            stroke="#286439"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          <path
            d="M45 36L68 13M54 27L53 18M60 22L68 25"
            stroke="#A4DB84"
            strokeWidth="1.7"
            strokeLinecap="round"
          />

          {/* Damaged yellowing leaf */}
          <path
            d="M41 55Q17 56 14 36Q34 33 42 48Z"
            fill="#EBC052"
            stroke="#A87532"
            strokeWidth="1.8"
          />

          <path
            d="M18 40L39 51"
            stroke="#AC853A"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Leaf disease spots */}
          <circle cx="25" cy="45" r="3.7" fill="#A45F36" />
          <circle cx="31" cy="41" r="2.4" fill="#BC7940" />
          <circle cx="33" cy="50" r="2" fill="#995631" />

          {/* Terracotta pot */}
          <path
            d="M24 60H61L56 76H29Z"
            fill="#BC6C43"
            stroke="#85462E"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          <path d="M43 63H59L56 75H43Z" fill="#A95638" />

          <rect
            x="21"
            y="55"
            width="43"
            height="9"
            rx="3"
            fill="#E59967"
            stroke="#A65B3E"
            strokeWidth="1.8"
          />

          <path
            d="M31 67L33 72M26 58H44"
            stroke="#F6BE91"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* AGRICULTURAL ASSISTANCE */}

      {name === "farm-help" && (
        <>
          {/* Grassy ground */}
          <ellipse cx="42" cy="74" rx="37" ry="7" fill="#78A74C" />

          <ellipse cx="42" cy="73" rx="26" ry="3" fill="#557B3C" />

          {/* Building */}
          <path
            d="M18 34H65V69H18Z"
            fill="#F5D29D"
            stroke="#99633D"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Wall shading */}
          <path d="M56 35H65V69H56Z" fill="#DEAF76" />

          {/* Chimney */}
          <path
            d="M57 20H64V32H57Z"
            fill="#B46547"
            stroke="#8D4837"
            strokeWidth="1.5"
          />

          {/* Terracotta roof */}
          <path
            d="M9 35L41 9L74 35L69 41L41 19L14 41Z"
            fill="#D66D4E"
            stroke="#8D4837"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          <path
            d="M19 32L41 14L63 32"
            stroke="#F3A682"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Wooden door */}
          <rect
            x="35"
            y="45"
            width="17"
            height="24"
            rx="2"
            fill="#986344"
            stroke="#70472F"
            strokeWidth="1.5"
          />

          <path d="M40 48V66M44 48V66" stroke="#B98357" strokeWidth="1.3" />

          <circle cx="47" cy="58" r="1.5" fill="#F2C968" />

          {/* Blue glass windows */}
          <rect
            x="23"
            y="43"
            width="9"
            height="13"
            rx="1"
            fill="#8AC9E2"
            stroke="#986344"
            strokeWidth="1.7"
          />

          <path d="M27.5 44V55M23 49H32" stroke="#FFF1D6" strokeWidth="1.5" />

          <rect x="56" y="43" width="5" height="13" rx="1" fill="#9CD7EA" />

          {/* Assistance symbol */}
          <circle cx="41" cy="33" r="8" fill="#FFF5DB" />

          <path
            d="M36 33H46M41 28V38"
            stroke="#487A44"
            strokeWidth="3.5"
            strokeLinecap="round"
          />

          {/* Plants beside the building */}
          <path
            d="M7 70V57M7 66Q1 63 2 57Q9 57 7 64M7 63Q11 54 15 58Q16 64 7 67"
            fill="#94CF63"
            stroke="#427D39"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          <path
            d="M73 70V57M73 64Q66 63 66 56Q73 56 73 64M73 64Q80 54 83 59Q82 66 73 66"
            fill="#A4D16D"
            stroke="#427D39"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}

      {/* EMPTY REPORTS */}

      {name === "empty-reports" && (
        <>
          {/* Ground shadow */}
          <ellipse cx="42" cy="75" rx="32" ry="4" fill="#D8C6B0" opacity=".7" />

          {/* Back document */}
          <rect
            x="23"
            y="12"
            width="38"
            height="49"
            rx="3"
            fill="#FFFDF5"
            stroke="#9AABA5"
            strokeWidth="1.8"
            transform="rotate(10 42 36)"
          />

          <path
            d="M37 22L53 25M36 28L52 31"
            stroke="#A8BBB2"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Front document */}
          <g transform="rotate(-7 32 40)">
            <rect
              x="15"
              y="19"
              width="35"
              height="43"
              rx="3"
              fill="#FFFFFF"
              stroke="#B4A899"
              strokeWidth="1.8"
            />

            <rect x="22" y="25" width="13" height="4" rx="1" fill="#74A9C7" />

            <path
              d="M22 35H43M22 41H43M22 47H35"
              stroke="#A2B5BF"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* Document tray */}
          <path
            d="M12 49H72L66 74H18Z"
            fill="#C68D51"
            stroke="#936238"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Front panel */}
          <path
            d="M12 49H32L36 56H48L52 49H72L66 74H18Z"
            fill="#E6B67C"
            stroke="#AB7946"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          {/* Tray shading */}
          <path d="M61 56H70L66 73H57Z" fill="#CC965B" />

          {/* Tray handle */}
          <rect x="33" y="61" width="18" height="5" rx="2" fill="#9D6A3E" />

          <path
            d="M22 69H53"
            stroke="#F7D29C"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Green new-report symbol */}
          <circle
            cx="65"
            cy="22"
            r="10"
            fill="#78AD59"
            stroke="#47783C"
            strokeWidth="1.5"
          />

          <path
            d="M60 22H70M65 17V27"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
