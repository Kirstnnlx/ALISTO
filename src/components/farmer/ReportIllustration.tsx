type ReportIllustrationProps = {
  name:
    | "pest"
    | "weather"
    | "water"
    | "other"
    | "help"
    | "inspection"
    | "information"
    | "unsure"
    | "location"
    | "verified-location"
    | "camera";
  className?: string;
};

export default function ReportIllustration({
  name,
  className = "h-12 w-12",
}: ReportIllustrationProps) {
  return (
    <svg
      viewBox="0 0 84 84"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* ===================================
          1. PEST / CROP DISEASE
      =================================== */}

      {name === "pest" && (
        <>
          <ellipse cx="43" cy="76" rx="28" ry="4" fill="#D9CDB6" />

          <path
            d="M13 66Q-1 22 69 8Q83 57 13 66Z"
            fill="#64AD44"
            stroke="#35763A"
            strokeWidth="2"
          />

          <path d="M13 66Q38 39 69 8Q80 57 13 66Z" fill="#3F903F" />

          <path
            d="M8 74L66 12M27 54L18 33M39 41L57 48M49 30L43 19"
            stroke="#B5DB76"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <circle cx="23" cy="34" r="5" fill="#D7BC59" />
          <circle cx="52" cy="24" r="4" fill="#A97D37" />

          {/* Insect */}

          <g transform="rotate(25 49 51)">
            <path
              d="M40 45L32 40M39 53L29 53M40 60L33 66M58 45L66 40M59 53L69 53M58 60L65 66"
              stroke="#3D3030"
              strokeWidth="2.5"
              strokeLinecap="round"
            />

            <ellipse
              cx="49"
              cy="54"
              rx="12"
              ry="15"
              fill="#DC4935"
              stroke="#75392D"
              strokeWidth="2"
            />

            <ellipse cx="49" cy="40" rx="7" ry="6" fill="#363631" />

            <path d="M49 42V68" stroke="#83392E" strokeWidth="2" />

            <circle cx="43" cy="48" r="3" fill="#40332D" />
            <circle cx="55" cy="48" r="3" fill="#40332D" />
            <circle cx="43" cy="59" r="2.5" fill="#40332D" />
            <circle cx="55" cy="59" r="2.5" fill="#40332D" />

            <path
              d="M40 46Q42 43 46 44"
              stroke="#FFB5A2"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>
        </>
      )}

      {/* ===================================
          2. WEATHER DAMAGE
      =================================== */}

      {name === "weather" && (
        <>
          <ellipse cx="41" cy="75" rx="35" ry="5" fill="#B2CB78" />

          {/* Storm cloud */}

          <path
            d="M14 32C2 29 7 13 19 15C20 0 45 0 49 14C66 5 81 22 70 32Z"
            fill="#6C8299"
            stroke="#4E667D"
            strokeWidth="2"
          />

          <path
            d="M14 26Q9 18 20 19Q22 4 40 10Q45 12 47 19Q63 13 70 25"
            stroke="#B0C1D0"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Lightning */}

          <path
            d="M39 28L29 48H41L33 64L57 39H44L53 28Z"
            fill="#FFD254"
            stroke="#D59A2B"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />

          {/* Rain */}

          <path
            d="M16 39L12 49M24 46L20 56M68 38L64 48M77 46L73 56"
            stroke="#489CCC"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Affected crops */}

          <path
            d="M20 73Q21 58 10 51M59 73Q62 59 76 52"
            stroke="#39763A"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <path
            d="M20 63Q3 64 5 49Q18 48 20 63M60 65Q61 46 80 49Q79 65 60 65"
            fill="#73B44C"
            stroke="#408443"
            strokeWidth="1.6"
          />

          <path
            d="M22 73Q30 60 47 69"
            stroke="#A17C40"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}

      {/* ===================================
          3. WATER / IRRIGATION PROBLEM
      =================================== */}

      {name === "water" && (
        <>
          {/* Dry ground */}

          <ellipse
            cx="42"
            cy="72"
            rx="35"
            ry="8"
            fill="#D6AC73"
            stroke="#B28A54"
            strokeWidth="1.5"
          />

          <path
            d="M17 68L28 72L24 77M65 66L56 70L61 77M39 65L44 70L36 75"
            stroke="#A98251"
            strokeWidth="1.5"
          />

          {/* Water droplet */}

          <path
            d="M41 5C33 20 17 37 17 49A24 24 0 0 0 65 49C65 36 49 20 41 5Z"
            fill="#41B4E1"
            stroke="#287CA8"
            strokeWidth="2"
          />

          <path d="M41 8Q64 40 62 51Q59 69 41 72Q51 57 47 42Z" fill="#218DC8" />

          <path
            d="M32 27Q22 42 24 49"
            stroke="#C1F2FF"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <ellipse
            cx="30"
            cy="56"
            rx="4"
            ry="6"
            fill="#91DEF4"
            transform="rotate(-35 30 56)"
          />

          {/* Small plant */}

          <path
            d="M68 69V48"
            stroke="#4D843D"
            strokeWidth="2"
            strokeLinecap="round"
          />

          <path
            d="M68 58Q54 56 55 46Q67 45 68 58M68 56Q68 40 81 43Q81 54 68 59"
            fill="#82B54D"
            stroke="#4D843D"
            strokeWidth="2"
          />
        </>
      )}

      {/* ===================================
          4. OTHER PROBLEMS
      =================================== */}

      {name === "other" && (
        <>
          <ellipse cx="42" cy="75" rx="28" ry="4" fill="#D8C9B5" />

          {/* Clipboard */}

          <rect
            x="13"
            y="8"
            width="49"
            height="67"
            rx="6"
            fill="#AE7948"
            stroke="#79502E"
            strokeWidth="2"
          />

          <rect x="19" y="15" width="37" height="53" rx="3" fill="#FFFDF1" />

          <rect
            x="26"
            y="4"
            width="23"
            height="14"
            rx="4"
            fill="#93A9B2"
            stroke="#667A86"
            strokeWidth="1.6"
          />

          <path
            d="M24 28H47M24 36H45M24 44H40M24 52H35"
            stroke="#A5B8B4"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Warning sign */}

          <path
            d="M57 31L80 69Q82 74 76 74H35Q29 74 32 69L53 31Q55 27 57 31Z"
            fill="#FFCB53"
            stroke="#BD8729"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          <path
            d="M38 67L55 36"
            stroke="#FFE5A1"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <path
            d="M56 45V57"
            stroke="#79542D"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <circle cx="56" cy="65" r="2.6" fill="#79542D" />
        </>
      )}

      {/* ===================================
          5. REQUEST ASSISTANCE
      =================================== */}

      {name === "help" && (
        <>
          <ellipse cx="42" cy="76" rx="34" ry="4" fill="#DFD0B9" />

          {/* Plant */}

          <path
            d="M39 38V7"
            stroke="#40843C"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <path
            d="M39 29Q15 29 14 10Q37 8 39 29Z"
            fill="#8AC654"
            stroke="#4D903B"
            strokeWidth="1.5"
          />

          <path
            d="M39 23Q39 2 65 5Q66 24 39 30Z"
            fill="#4AA454"
            stroke="#337A3F"
            strokeWidth="1.5"
          />

          <path
            d="M14 10L36 27M61 9L43 24"
            stroke="#C2DF84"
            strokeWidth="1.8"
          />

          {/* Terracotta pot */}

          <path
            d="M26 36H54L50 53H30Z"
            fill="#BD6B42"
            stroke="#905138"
            strokeWidth="1.5"
          />

          <rect x="23" y="33" width="34" height="8" rx="2" fill="#E49A67" />

          {/* Helping hand */}

          <path
            d="M5 51L17 44Q23 40 33 45L48 50Q53 54 48 58L34 55L53 58L67 48Q75 44 79 51L59 70Q54 74 43 73L18 65L5 68Z"
            fill="#E7AD80"
            stroke="#AC704D"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          <path
            d="M22 48L32 48L45 53"
            stroke="#F9D4B2"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <rect
            x="2"
            y="48"
            width="17"
            height="24"
            rx="3"
            fill="#4B92B7"
            stroke="#346C90"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* ===================================
          6. REQUEST INSPECTION
      =================================== */}

      {name === "inspection" && (
        <>
          <ellipse cx="42" cy="75" rx="31" ry="4" fill="#DAD1C1" />

          {/* Leaf */}

          <path
            d="M14 65Q-1 20 57 7Q75 52 14 65Z"
            fill="#75B64E"
            stroke="#438840"
            strokeWidth="2"
          />

          <path
            d="M12 69L55 11M30 44L19 27M39 33L52 36"
            stroke="#C4E38D"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <circle cx="29" cy="32" r="5" fill="#B18B42" />

          {/* Magnifying glass handle */}

          <path
            d="M56 56L75 75"
            stroke="#704D36"
            strokeWidth="12"
            strokeLinecap="round"
          />

          <path
            d="M56 54L74 72"
            stroke="#B88B56"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Glass */}

          <circle
            cx="43"
            cy="42"
            r="23"
            fill="#BFEAF4"
            fillOpacity=".48"
            stroke="#385F75"
            strokeWidth="5"
          />

          <circle cx="43" cy="42" r="19" stroke="#91BACF" strokeWidth="2" />

          <path
            d="M29 36Q33 27 43 27"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}

      {/* ===================================
          7. PROVIDE INFORMATION
      =================================== */}

      {name === "information" && (
        <>
          <ellipse cx="42" cy="76" rx="28" ry="4" fill="#D7CCBA" />

          {/* Clipboard */}

          <rect
            x="15"
            y="8"
            width="48"
            height="65"
            rx="5"
            fill="#B78755"
            stroke="#815939"
            strokeWidth="2"
          />

          <rect x="21" y="14" width="36" height="52" rx="2" fill="#FFFEF8" />

          <rect
            x="28"
            y="4"
            width="22"
            height="13"
            rx="4"
            fill="#7996A6"
            stroke="#4F768A"
            strokeWidth="1.5"
          />

          <path
            d="M27 27H49M27 35H49M27 43H45M27 51H39"
            stroke="#A4B5BD"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Pencil */}

          <path
            d="M39 60L67 22L75 28L47 66L36 72Z"
            fill="#E8AF3C"
            stroke="#AE782B"
            strokeWidth="1.6"
          />

          <path d="M36 72L39 60L47 66Z" fill="#D7BA93" />

          <path d="M36 72L38 66L42 69Z" fill="#493D50" />

          <path d="M67 22L72 16Q77 13 81 20L75 28Z" fill="#DE837A" />

          <path d="M43 59L69 26" stroke="#FFE19A" strokeWidth="2" />
        </>
      )}

      {/* ===================================
          8. UNSURE / NEED GUIDANCE
      =================================== */}

      {name === "unsure" && (
        <>
          <ellipse cx="42" cy="75" rx="29" ry="4" fill="#DAD0BF" />

          {/* Blue speech bubble */}

          <path
            d="M8 33C8 5 72 3 75 33C77 53 59 66 34 63L16 75L19 58Q8 49 8 33Z"
            fill="#56A8DA"
            stroke="#3479A5"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          <path
            d="M62 14Q78 24 72 43Q64 62 34 63L16 75L19 58Q49 60 61 40Z"
            fill="#348FC3"
          />

          <path
            d="M18 26Q23 14 40 13"
            stroke="#A8E0FA"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Question mark */}

          <path
            d="M31 27C31 13 55 13 55 27C55 36 42 36 42 46"
            stroke="#FFFFFF"
            strokeWidth="6"
            strokeLinecap="round"
          />

          <circle cx="42" cy="55" r="3.8" fill="#FFFFFF" />
        </>
      )}

      {/* ===================================
          9. FARM LOCATION
      =================================== */}

      {name === "location" && (
        <>
          {/* Folded map */}

          <path
            d="M7 24L30 12L53 23L77 12V65L53 77L30 66L7 77Z"
            fill="#E8EBCB"
            stroke="#A5AE84"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          <path d="M30 12V66L53 77V23Z" fill="#B4D18D" />

          <path d="M9 47L29 33L53 46L75 32" stroke="#FFFFFF" strokeWidth="5" />

          {/* Realistic red marker */}

          <path
            d="M43 5A18 18 0 0 0 25 23C25 39 43 56 43 56S61 39 61 23A18 18 0 0 0 43 5Z"
            fill="#E63F35"
            stroke="#A91822"
            strokeWidth="1.8"
          />

          <path d="M43 54Q63 29 58 17Q56 10 49 7Q58 28 43 54Z" fill="#B52026" />

          <path
            d="M31 18Q34 10 42 10"
            stroke="#FFA79A"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <circle cx="43" cy="23" r="7.5" fill="#FFFFFF" />
        </>
      )}

      {/* ===================================
          10. VERIFIED LOCATION
      =================================== */}

      {name === "verified-location" && (
        <>
          <ellipse cx="42" cy="76" rx="26" ry="4" fill="#CDD9C8" />

          {/* Green shield */}

          <path
            d="M42 5L72 17V40Q70 61 42 77Q14 61 12 40V17Z"
            fill="#58A75D"
            stroke="#34743E"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          <path d="M42 9L67 20V40Q65 59 42 71Z" fill="#388E4D" />

          <path
            d="M18 38V22L41 13"
            stroke="#A3D69B"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Check mark */}

          <path
            d="M27 40L38 52L58 28"
            stroke="#FFFFFF"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* ===================================
          11. CAMERA / PHOTO ATTACHMENT
      =================================== */}

      {name === "camera" && (
        <>
          <ellipse cx="42" cy="72" rx="32" ry="5" fill="#D6D1C7" />

          {/* Camera top */}

          <path
            d="M26 23L31 12H52L58 23Z"
            fill="#6D8495"
            stroke="#394E60"
            strokeWidth="2"
          />

          {/* Camera body */}

          <rect
            x="8"
            y="22"
            width="68"
            height="47"
            rx="8"
            fill="#3D5263"
            stroke="#253747"
            strokeWidth="2"
          />

          <path d="M10 31Q9 23 19 23H65Q74 23 74 31Z" fill="#91A7B6" />

          <rect x="15" y="16" width="13" height="7" rx="2" fill="#617989" />

          {/* Camera lens */}

          <circle
            cx="43"
            cy="45"
            r="18"
            fill="#203847"
            stroke="#B5C4CC"
            strokeWidth="3"
          />

          <circle cx="43" cy="45" r="13" fill="#438DB7" />

          <circle cx="43" cy="45" r="8" fill="#274F7A" />

          {/* Lens reflection */}

          <ellipse
            cx="39"
            cy="39"
            rx="5"
            ry="3"
            fill="#BEE9F9"
            transform="rotate(-30 39 39)"
          />

          {/* Flash */}

          <rect x="61" y="29" width="9" height="5" rx="1.5" fill="#F5D480" />

          <path
            d="M17 60H25"
            stroke="#8297A7"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}
