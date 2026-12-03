type IllustrationName =
  | "identity"
  | "email"
  | "phone"
  | "location"
  | "crops"
  | "security";

type ProfileIllustrationProps = {
  name: IllustrationName;
  className?: string;
};

export default function ProfileIllustration({
  name,
  className = "h-12 w-12",
}: ProfileIllustrationProps) {
  return (
    <svg
      viewBox="0 0 84 84"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
      fill="none"
    >
      {/* PERSONAL INFORMATION */}

      {name === "identity" && (
        <>
          <rect
            x="11"
            y="16"
            width="62"
            height="57"
            rx="7"
            fill="#BD8650"
            stroke="#85542F"
            strokeWidth="1.5"
          />
          <rect x="15" y="19" width="54" height="49" rx="4" fill="#FFF8E9" />
          <rect x="19" y="26" width="24" height="33" rx="4" fill="#C2DEE8" />
          <path d="M20 59V53Q20 45 31 45Q42 45 42 53V59Z" fill="#498736" />
          <path d="M28 40H34V48H28Z" fill="#B77A44" />
          <ellipse cx="31" cy="37" rx="8" ry="10" fill="#DCA66D" />
          <path
            d="M23 37Q18 24 31 25Q43 25 39 37L34 31L23 35Z"
            fill="#493023"
          />
          <circle cx="28" cy="37" r="1" fill="#493023" />
          <circle cx="34" cy="37" r="1" fill="#493023" />
          <path d="M28 41Q31 43 34 41" stroke="#985A37" strokeLinecap="round" />
          <path
            d="M49 29H62M49 36H62M49 43H59M49 54H62M49 59H58"
            stroke="#917253"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <rect
            x="30"
            y="8"
            width="24"
            height="15"
            rx="4"
            fill="#45634F"
            stroke="#2D4834"
            strokeWidth="1.5"
          />
          <rect x="36" y="11" width="12" height="4" rx="2" fill="#DCE1CE" />
        </>
      )}

      {/* EMAIL */}

      {name === "email" && (
        <>
          <rect
            x="8"
            y="28"
            width="68"
            height="46"
            rx="6"
            fill="#2674B8"
            stroke="#1C548A"
            strokeWidth="1.5"
          />
          <path
            d="M8 31L42 9L76 31L42 56Z"
            fill="#428ED1"
            stroke="#1C548A"
            strokeWidth="1.5"
          />
          <rect
            x="22"
            y="13"
            width="41"
            height="43"
            rx="3"
            fill="#FFFFFF"
            stroke="#B3B9BA"
            transform="rotate(5 42 35)"
          />
          <path
            d="M30 23H54M30 30H54M30 37H48"
            stroke="#7B9EAD"
            strokeWidth="2.7"
            strokeLinecap="round"
          />
          <path
            d="M8 32L42 54L76 32V67Q76 74 69 74H15Q8 74 8 67Z"
            fill="#67AFEA"
            stroke="#2469A6"
            strokeWidth="1.5"
          />
          <path
            d="M9 70L31 47M75 70L53 47"
            stroke="#3988CB"
            strokeWidth="1.8"
          />
          <path
            d="M9 72L42 51L75 72"
            fill="#86C3F1"
            stroke="#3988CB"
            strokeWidth="1.5"
          />
          <circle cx="42" cy="53" r="7" fill="#D64B38" stroke="#A62923" />
          <path
            d="M39 53L41 55L45 50"
            stroke="#FFE9CF"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}

      {/* PHONE */}

      {name === "phone" && (
        <>
          <rect
            x="21"
            y="5"
            width="40"
            height="74"
            rx="8"
            fill="#38434B"
            stroke="#202B33"
            strokeWidth="1.6"
          />
          <rect x="25" y="9" width="32" height="66" rx="5" fill="#EEF3F6" />
          <rect x="27" y="15" width="28" height="52" rx="3" fill="#B9E3F3" />
          <path d="M27 15H55L27 60Z" fill="#D6F1FB" />
          <circle cx="41" cy="40" r="12" fill="#329747" />
          <path
            d="M36 32Q30 35 37 44Q44 51 49 45L44 40L40 44L35 38L40 35Z"
            fill="#FFFFFF"
          />
          <rect x="35" y="10" width="12" height="2.5" rx="1" fill="#58616A" />
          <path
            d="M35 71H47"
            stroke="#88959E"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M66 24Q74 33 66 42M71 18Q84 33 71 48"
            stroke="#39A34B"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* FARM LOCATION */}

      {name === "location" && (
        <>
          <path
            d="M6 31L29 24L55 32L78 24V69L55 76L29 69L6 76Z"
            fill="#A4D278"
            stroke="#648C43"
            strokeWidth="1.5"
          />
          <path d="M29 24V69L55 76V32Z" fill="#D9E9B6" />
          <path
            d="M9 46L29 36L55 48L75 38M13 73L38 46L62 73"
            stroke="#FFFDF2"
            strokeWidth="7"
          />
          <path d="M13 32Q5 40 19 48L25 38Z" fill="#70B8E3" />
          <path d="M62 54L75 48V65L62 70Z" fill="#6FAE54" />
          <path d="M29 24V69M55 32V76" stroke="#73944F" strokeWidth="1.2" />
          <ellipse
            cx="42"
            cy="56"
            rx="13"
            ry="4"
            fill="#456B30"
            opacity=".25"
          />
          <path
            d="M42 57C42 57 22 36 22 23A20 20 0 0 1 62 23C62 36 42 57 42 57Z"
            fill="#E14D36"
            stroke="#AF3025"
            strokeWidth="1.5"
          />
          <path
            d="M42 5Q28 10 28 25"
            stroke="#FF9074"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle
            cx="42"
            cy="23"
            r="8.5"
            fill="#FFFDF3"
            stroke="#AF3025"
            strokeWidth="1.2"
          />
        </>
      )}

      {/* CROPS */}

      {name === "crops" && (
        <>
          <ellipse
            cx="42"
            cy="72"
            rx="33"
            ry="7"
            fill="#B68B60"
            opacity=".35"
          />
          <path
            d="M10 65Q19 54 42 56Q65 54 74 65L66 73H18Z"
            fill="#956039"
            stroke="#704326"
            strokeWidth="1.5"
          />
          <path
            d="M11 65Q42 52 73 65"
            fill="#BA8750"
            stroke="#704326"
            strokeWidth="1.5"
          />
          <path
            d="M42 64V14M42 48L22 33M42 35L63 19"
            stroke="#2D7636"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M41 47Q13 50 8 23Q34 17 41 47Z"
            fill="#57AC38"
            stroke="#2D7636"
            strokeWidth="1.5"
          />
          <path
            d="M43 34Q46 8 75 10Q73 37 43 34Z"
            fill="#328B35"
            stroke="#226629"
            strokeWidth="1.5"
          />
          <path
            d="M42 22Q25 12 33 2Q49 5 42 22Z"
            fill="#80BC42"
            stroke="#397D2D"
            strokeWidth="1.5"
          />
          <path
            d="M14 28L38 44M48 30L68 15"
            stroke="#ADD56C"
            strokeWidth="1.5"
          />
          <path
            d="M23 67L29 69M51 64L57 67"
            stroke="#D7AD7D"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* ACCOUNT SECURITY */}

      {name === "security" && (
        <>
          <path
            d="M42 5L73 18V39Q73 62 42 79Q11 62 11 39V18Z"
            fill="#2671B6"
            stroke="#194A81"
            strokeWidth="1.8"
          />
          <path
            d="M42 12L65 23V40Q65 57 42 70Q19 57 19 40V23Z"
            fill="#519CE0"
          />
          <path d="M42 12V70Q65 57 65 40V23Z" fill="#347FC6" />
          <path
            d="M31 37V27A11 11 0 0 1 53 27V37"
            stroke="#59626B"
            strokeWidth="6"
          />
          <path
            d="M31 33V27A11 11 0 0 1 53 27"
            stroke="#D8E1E5"
            strokeWidth="2.5"
          />
          <rect
            x="26"
            y="34"
            width="32"
            height="26"
            rx="4"
            fill="#F4BA38"
            stroke="#B58120"
            strokeWidth="1.5"
          />
          <rect x="29" y="37" width="26" height="5" rx="2" fill="#FFDC78" />
          <circle cx="42" cy="45" r="4" fill="#765322" />
          <path d="M42 46V53" stroke="#765322" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}
