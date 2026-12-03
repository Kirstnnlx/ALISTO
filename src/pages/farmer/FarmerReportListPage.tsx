import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Check, ChevronDown, ChevronRight, Plus, X } from "lucide-react";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import ReportIllustration from "../../components/farmer/ReportIllustration";

// TYPES

type ReportStatus = "submitted" | "reviewing" | "resolved";

type ReportFilter = "all" | ReportStatus;

type AssignedExpert = {
  name: string;
  specialization?: string;
  affiliation?: string;
};

type FarmerReport = {
  id: string;
  referenceNo: string;
  title: string;
  crops: string[];
  date: string;
  stage: 0 | 1 | 2 | 3 | 4 | 5;

  description: string;
  assistance: string;
  location: string;
  photoUrls: string[];
  expert: AssignedExpert | null;
};

// SAMPLE DATA FOR UI DEVELOPMENT ONLY

const sampleReports: FarmerReport[] = [
  {
    id: "1",
    referenceNo: "AL-2026-0013",
    title: "Peste / Sakit sa Pananim",
    crops: ["Palay", "Mangga"],
    date: "2026-12-02",
    stage: 2,

    description:
      "May mga butas at naninilaw na bahagi sa dahon ng aking mga pananim. Napansin ko rin na unti-unti silang nalalanta.",

    assistance: "Magpasuri ng Problema",
    location: "Alangilan",
    photoUrls: [],

    expert: {
      name: "Juan Dela Cruz",
      specialization: "Dalubhasa sa Sakit ng Pananim",
      affiliation: "Tanggapan ng Pagsasaka",
    },
  },

  {
    id: "2",
    referenceNo: "AL-2026-0012",
    title: "Problema sa Tubig / Patubig",
    crops: ["Mangga"],
    date: "2026-12-01",
    stage: 1,

    description:
      "Mahina ang daloy ng tubig papunta sa aking sakahan. Nahihirapan akong diligan ang mga pananim.",

    assistance: "Humingi ng Tulong",
    location: "Alangilan",
    photoUrls: [],
    expert: null,
  },

  {
    id: "3",
    referenceNo: "AL-2026-0010",
    title: "Pinsala dahil sa Panahon",
    crops: ["Mais"],
    date: "2026-11-28",
    stage: 5,

    description:
      "Nasira ang ilang pananim na mais dahil sa malakas na ulan at hangin.",

    assistance: "Magpasuri ng Problema",
    location: "Alangilan",
    photoUrls: [],

    expert: {
      name: "Maria Santos",
      specialization: "Dalubhasa sa Pananim",
      affiliation: "Tanggapan ng Pagsasaka",
    },
  },
];

// REPORT PROGRESS STAGES

const progressStages = [
  {
    title: "Natanggap na ang iyong ulat",
    description: "Natanggap na ng Tanggapan ng Pagsasaka ang iyong ulat.",
  },
  {
    title: "Sinusuri na ng eksperto",
    description:
      "Pinag-aaralan na ng eksperto ang iyong iniulat na problema sa pananim.",
  },
  {
    title: "Papunta na ang eksperto",
    description:
      "Papunta na ang eksperto sa inyong lugar upang personal na suriin ang iyong pananim.",
  },
  {
    title: "Kasalukuyang inaasikaso",
    description:
      "Isinasagawa na ang pagsusuri at kinakailangang tulong sa iyong pananim.",
  },
  {
    title: "Nalutas na ang problema",
    description: "Natapos na ang pag-asikaso sa iyong iniulat na problema.",
  },
];

// STATUS COLORS

const statusStyles = {
  submitted: {
    label: "Naisumite",
    background: "#F7E6DF",
    color: "#9A6257",
  },
  reviewing: {
    label: "Sinusuri",
    background: "#F9EDDC",
    color: "#946539",
  },
  resolved: {
    label: "Nalutas",
    background: "#EAF0E2",
    color: "#567345",
  },
};

function getReportStatus(stage: FarmerReport["stage"]): ReportStatus {
  if (stage === 5) return "resolved";
  if (stage >= 2) return "reviewing";

  return "submitted";
}

function formatReportDate(date: string) {
  return new Intl.DateTimeFormat("fil-PH", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date(date));
}

// ILLUSTRATED PAGE HEADER

function ReportsHeader() {
  return (
    <section
      className="
        relative isolate flex min-h-[125px]
        items-center overflow-hidden
        rounded-[16px]
        border border-[#DCC4B3]
        bg-[#F3DFD4]
        px-5 py-6
        sm:min-h-[155px]
        sm:px-7
      "
    >
      {/* SUNSET BACKGROUND */}

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20"
        style={{
          background:
            "linear-gradient(115deg, #FBEDE3 0%, #F3DED0 55%, #E9B69D 100%)",
        }}
      />

      {/* CUSTOM AGRICULTURAL ILLUSTRATION */}

      <svg
        viewBox="0 0 190 150"
        preserveAspectRatio="xMaxYMax meet"
        className="
          pointer-events-none absolute
          bottom-0 right-0 -z-10
          h-full w-[46%]
        "
        aria-hidden="true"
      >
        {/* Sun */}

        <circle cx="140" cy="35" r="28" fill="#FBE2B4" />

        {/* Mountains */}

        <path d="M0 150Q48 67 95 112Q144 56 190 88V150Z" fill="#C8AA93" />

        <path d="M18 150Q80 98 128 125Q164 95 190 107V150Z" fill="#A0A487" />

        {/* Fields */}

        <path d="M36 150Q120 117 190 130V150Z" fill="#82906B" />

        <path
          d="M91 150L128 125M119 150L148 128M148 150L169 130"
          stroke="#C4CCA7"
          strokeWidth="1.8"
          fill="none"
        />

        {/* Stacked report papers */}

        <g transform="translate(59 29)">
          <rect
            x="-8"
            y="12"
            width="65"
            height="88"
            rx="5"
            fill="#C68F77"
            transform="rotate(-17 20 45)"
          />

          <g transform="rotate(9 40 50)">
            <rect x="8" y="5" width="70" height="103" rx="7" fill="#B28B70" />

            <rect x="14" y="11" width="58" height="91" rx="3" fill="#FFF9EB" />

            {/* Clipboard clip */}

            <rect x="29" y="0" width="29" height="18" rx="5" fill="#675267" />

            {/* Checklist */}

            {[34, 54, 74].map((y) => (
              <g key={y}>
                <rect
                  x="22"
                  y={y - 7}
                  width="11"
                  height="12"
                  rx="2"
                  fill="#DFE8CF"
                />

                <path
                  d={`M24 ${y - 1}l3 3l5 -7`}
                  stroke="#65814C"
                  strokeWidth="1.8"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                <path
                  d={`M40 ${y - 1}H64`}
                  stroke="#C7B29F"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        </g>

        {/* Small plants */}

        <g stroke="#70875B" strokeWidth="2" fill="none" strokeLinecap="round">
          <path d="M174 150V109M174 126L164 117M174 137L184 128" />

          <path d="M37 150V127M37 138L28 131" />
        </g>

        <g fill="#82966B">
          <ellipse
            cx="164"
            cy="117"
            rx="3"
            ry="7"
            transform="rotate(-40 164 117)"
          />

          <ellipse
            cx="184"
            cy="128"
            rx="3"
            ry="7"
            transform="rotate(40 184 128)"
          />
        </g>
      </svg>

      {/* HEADER TEXT */}

      <div className="relative max-w-[62%]">
        <h1
          className="
            font-[family-name:var(--font-display)]
            text-[23px] font-extrabold
            leading-tight tracking-tight
            text-[#493548]
            sm:text-[30px]
          "
        >
          Aking mga Ulat
        </h1>

        <p
          className="
            mt-2 text-[11px]
            leading-relaxed text-[#795D44]
            sm:text-[13px]
          "
        >
          Bawat ulat, may progreso.
        </p>
      </div>
    </section>
  );
}

const assistanceIllustrations: Record<
  string,
  "help" | "inspection" | "information" | "unsure"
> = {
  "Humingi ng Tulong": "help",
  "Magpasuri ng Problema": "inspection",
  "Magbigay ng Impormasyon": "information",
  "Hindi Sigurado": "unsure",
};

function ReportPhotoIcon() {
  return (
    <svg
      viewBox="0 0 84 84"
      className="h-10 w-10 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      {/* BACK PHOTO */}

      <rect
        x="24"
        y="8"
        width="48"
        height="61"
        rx="4"
        fill="#E8E2D8"
        stroke="#B8A48F"
        strokeWidth="1.8"
        transform="rotate(10 48 38)"
      />

      {/* FRONT POLAROID */}

      <rect
        x="9"
        y="9"
        width="55"
        height="66"
        rx="4"
        fill="#FFFFFF"
        stroke="#B8A48F"
        strokeWidth="1.8"
      />

      {/* BLUE SKY */}

      <rect x="14" y="14" width="45" height="46" rx="2" fill="#A8DCF2" />

      {/* SUN */}

      <circle cx="26" cy="26" r="7" fill="#FFD15A" />

      {/* MOUNTAINS */}

      <path d="M14 48L29 33L43 46L50 36L59 46V60H14Z" fill="#91C46B" />

      {/* GREEN FIELDS */}

      <path d="M14 54L28 43L40 51L50 44L59 51V60H14Z" fill="#4C984B" />

      {/* PHOTO HIGHLIGHT */}

      <path
        d="M17 17H39"
        stroke="#E8F8FF"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* POLAROID LABEL */}

      <path
        d="M25 67H48"
        stroke="#C7B39E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// EXPANDED REPORT DETAILS AND ASSIGNED EXPERT

function ReportDetails({ report }: { report: FarmerReport }) {
  const [showDetails, setShowDetails] = useState(true);

  return (
    <div
      className="
        space-y-5
        border-t border-[#EEE3D8]
        bg-[#FCF8F3]
        px-4 pb-4 pt-5
        sm:px-5
      "
    >
      {/* ====================================== */}
      {/* ORIGINAL REPORT DETAILS                */}
      {/* ====================================== */}

      <section className="space-y-3">
        {/* Section heading */}

        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="
              h-[17px] w-[3px]
              shrink-0 rounded-full
              bg-[#995344]
            "
          />

          <h3
            className="
              text-[13px] font-extrabold
              text-[#493548]
              sm:text-[14px]
            "
          >
            Detalye ng Ulat
          </h3>
        </div>

        {/* Report information container */}

        <div
          className="
            rounded-[10px]
            border border-[#DFD0C0]
            bg-white
            p-3.5 sm:p-4
          "
        >
          {/* Original farmer description */}

          <p
            className="
              whitespace-pre-wrap break-words
              text-[12px] leading-[1.75]
              text-[#493548]
              sm:text-[13px]
            "
          >
            {report.description || "Walang inilagay na detalye."}
          </p>

          {/* Additional report information */}

          {showDetails && (
            <div className="mt-4 space-y-4">
              {/* Subtle separator */}

              <div className="h-px w-full bg-[#EEE5DC]" />

              {/* Assistance and location */}

              <div className="grid grid-cols-2 gap-4">
                {/* ASSISTANCE */}

                <div className="min-w-0">
                  <p
                    className="
                        mb-2 text-[10px]
                        font-medium text-[#795D44]
                        sm:text-[11px]
                    "
                  >
                    Kailangan
                  </p>

                  <div className="flex items-center gap-2">
                    <ReportIllustration
                      name={
                        assistanceIllustrations[report.assistance] ??
                        "information"
                      }
                      className="h-8 w-8 shrink-0"
                    />

                    <p
                      className="
                        min-w-0 break-words
                        text-[12px] font-semibold
                        leading-snug text-[#493548]
                        sm:text-[13px]
                        "
                    >
                      {report.assistance || "Walang nakasaad"}
                    </p>
                  </div>
                </div>

                {/* LOCATION */}

                <div className="min-w-0">
                  <p
                    className="
                        mb-2 text-[10px]
                        font-medium text-[#795D44]
                        sm:text-[11px]
                    "
                  >
                    Lokasyon
                  </p>

                  <div className="flex items-center gap-2">
                    <ReportIllustration
                      name="location"
                      className="h-8 w-8 shrink-0"
                    />

                    <p
                      className="
                        min-w-0 break-words
                        text-[12px] font-semibold
                        leading-snug text-[#493548]
                        sm:text-[13px]
                        "
                    >
                      {report.location || "Walang nakasaad"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Submitted photographs */}

              <div className="space-y-2">
                <h4
                  className="
                    text-[11px] font-semibold
                    text-[#795D44]
                    sm:text-[12px]
                  "
                >
                  Mga Inilakip na Larawan
                </h4>

                {report.photoUrls.length > 0 ? (
                  <div
                    className="
                      grid max-w-[300px]
                      grid-cols-3 gap-2
                    "
                  >
                    {report.photoUrls.map((photoUrl, index) => (
                      <a
                        key={`${photoUrl}-${index}`}
                        href={photoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Tingnan ang larawan ${index + 1}`}
                        className="
                            group block
                            overflow-hidden
                            rounded-[8px]
                            border border-[#D7C7B7]
                            bg-white p-1
                            transition-all duration-200
                            hover:border-[#C38E73]
                            hover:shadow-sm
                            focus-visible:outline-2
                            focus-visible:outline-[#C38E73]
                          "
                      >
                        <div
                          className="
                              aspect-square
                              overflow-hidden
                              rounded-[5px]
                              bg-[#F5EEE6]
                            "
                        >
                          <img
                            src={photoUrl}
                            alt={`Inilakip na larawan ${index + 1}`}
                            loading="lazy"
                            className="
                                block h-full w-full
                                object-cover
                                transition-transform
                                duration-300
                                group-hover:scale-105
                              "
                          />
                        </div>
                      </a>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <ReportPhotoIcon />

                    <p
                      className="
                        text-[11px]
                        leading-relaxed
                        text-[#795D44]
                        "
                    >
                      Walang inilakip na larawan.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Expand or collapse additional details */}

          <button
            type="button"
            aria-expanded={showDetails}
            onClick={() => setShowDetails((current) => !current)}
            className="
              mt-3 flex min-h-[36px]
              w-full cursor-pointer
              items-center justify-center
              gap-1.5
              rounded-md
              text-[#995344]
              transition-colors
              hover:text-[#493548]
              focus-visible:outline-2
              focus-visible:outline-[#995344]
            "
            style={{
              padding: 0,
              border: "none",
              backgroundColor: "transparent",
              boxShadow: "none",
            }}
          >
            <span
              style={{
                fontSize: "11px",
                fontWeight: 600,
                lineHeight: "16px",
              }}
            >
              {showDetails
                ? "Itago ang ibang detalye"
                : "Tingnan ang buong detalye"}
            </span>

            <ChevronDown
              size={13}
              strokeWidth={2}
              aria-hidden="true"
              className={`
                shrink-0
                transition-transform duration-200
                ${showDetails ? "rotate-180" : ""}
              `}
            />
          </button>
        </div>
      </section>

      {/* ====================================== */}
      {/* ASSIGNED EXPERT                        */}
      {/* ====================================== */}

      <section
        className="
          overflow-hidden
          rounded-[11px]
          border border-[#DCC9B9]
          bg-white
        "
      >
        {/* Expert section header */}

        <div
          className="
            bg-[#493548]
            px-3.5 py-2
            sm:px-4
        "
        >
          <h3
            className="
            text-[11px] font-semibold
            text-[#FFF9F0]
            sm:text-[12px]
        "
          >
            Nakatalagang Eksperto
          </h3>
        </div>

        {/* Assigned expert information */}

        <div className="px-3.5 py-3 sm:px-4">
          {report.expert ? (
            <div>
              {/* Expert name */}

              <p
                className="
                  break-words
                  text-[15px] font-extrabold
                  leading-snug
                  text-[#493548]
                  sm:text-[16px]
                "
              >
                {report.expert.name}
              </p>

              {/* Specialization */}

              {report.expert.specialization && (
                <p
                  className="
                    mt-1 text-[12px]
                    leading-relaxed
                    text-[#795D44]
                  "
                >
                  {report.expert.specialization}
                </p>
              )}

              {/* Official affiliation */}

              {report.expert.affiliation && (
                <p
                  className="
                    mt-1 text-[10px]
                    leading-relaxed
                    text-[#795D44]
                    sm:text-[11px]
                    "
                >
                  {report.expert.affiliation}
                </p>
              )}
            </div>
          ) : (
            /* No assigned expert yet */

            <div>
              <p
                className="
                  text-[13px] font-bold
                  text-[#795D44]
                "
              >
                Wala pang nakatalaga
              </p>

              <p
                className="
                  mt-1 text-[11px]
                  leading-relaxed
                  text-[#92735F]
                  sm:text-[12px]
                "
              >
                Naghihintay ng pagtatalaga mula sa Tanggapan ng Pagsasaka.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// REPORT PROGRESS TIMELINE

function ReportTimeline({ stage }: { stage: FarmerReport["stage"] }) {
  return (
    <div
      className="
        border-t border-[#EEE3D8]
        bg-[#FCF8F3]
        px-4 pb-4 pt-4
        sm:px-5
      "
    >
      {/* Timeline heading */}

      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[13px] font-bold text-[#493548]">
          Progreso ng Ulat
        </h3>

        <span className="text-[11px] font-medium text-[#795D44]">
          {stage}/5
        </span>
      </div>

      {/* Progress segments */}

      <div className="mb-5 flex gap-1">
        {progressStages.map((item, index) => (
          <span
            key={item.title}
            className={`h-[4px] flex-1 rounded-full ${
              index < stage ? "bg-[#4F7040]" : "bg-[#DFD4C7]"
            }`}
          />
        ))}
      </div>

      {stage === 0 && (
        <p className="mb-4 text-[12px] text-[#795D44]">
          Naisumite na ang iyong ulat at naghihintay ng pagtanggap ng tanggapan.
        </p>
      )}

      {/* Five-step timeline */}

      <ol className="space-y-0">
        {progressStages.map((item, index) => {
          const number = index + 1;

          const completed = number < stage || stage === 5;

          const current = number === stage && stage !== 5;

          const reached = number <= stage;

          return (
            <li
              key={item.title}
              aria-current={current ? "step" : undefined}
              className="flex items-stretch gap-3"
            >
              {/* Number or check indicator */}

              <div className="flex w-7 shrink-0 flex-col items-center">
                <div
                  className={`
                    flex h-7 w-7 shrink-0
                    items-center justify-center
                    rounded-full border
                    text-[11px] font-bold
                    ${
                      completed
                        ? "border-[#4F7040] bg-[#4F7040] text-[#FFF9F0]"
                        : current
                          ? "border-2 border-[#4F7040] bg-[#E5EDDA] text-[#4F7040]"
                          : "border-[#C5B3A2] bg-[#F4EDE5] text-[#97897E]"
                    }
                  `}
                >
                  {completed ? <Check size={14} strokeWidth={2.5} /> : number}
                </div>

                {/* Connecting line */}

                {index < progressStages.length - 1 && (
                  <span
                    className={`min-h-[25px] w-[2px] flex-1 ${
                      number < stage ? "bg-[#4F7040]" : "bg-[#D8CBBE]"
                    }`}
                  />
                )}
              </div>

              {/* Step information */}

              <div
                className={`min-w-0 flex-1 pt-1 ${
                  index === progressStages.length - 1 ? "pb-1" : "pb-5"
                }`}
              >
                <p
                  className={`text-[12px] font-bold leading-snug ${
                    reached ? "text-[#493548]" : "text-[#97897E]"
                  }`}
                >
                  {item.title}
                </p>

                {reached ? (
                  <p className="mt-1 text-[11px] leading-relaxed text-[#795D44]">
                    {item.description}
                  </p>
                ) : (
                  <p className="mt-1 text-[10px] text-[#97897E]">
                    Hindi pa nasisimulan
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// REPORT DETAILS POP-UP

function ReportModal({
  report,
  onClose,
}: {
  report: FarmerReport;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const reportStatus = getReportStatus(report.stage);
  const status = statusStyles[reportStatus];

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    const previousOverflow = document.body.style.overflow;

    dialog.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="report-modal-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="
        fixed inset-0 m-auto
        w-[calc(100%-24px)]
        max-w-[540px]
        overflow-hidden
        rounded-[18px]
        border border-[#D7C7B7]
        bg-[#FFFDF8] p-0
        text-[#493548]
        shadow-[0_20px_80px_rgba(62,43,32,0.25)]
        backdrop:bg-[#30251F]/50
        backdrop:backdrop-blur-[2px]
      "
    >
      <div className="flex flex-col" style={{ maxHeight: "92dvh" }}>
        {/* ================================== */}
        {/* FIXED MODAL HEADER                 */}
        {/* ================================== */}

        <header
          className="
            shrink-0
            border-b border-[#D8CBBE]
            px-5 pb-4 pt-4
            sm:px-6
        "
          style={{
            background:
              "linear-gradient(115deg, #FFF8EE 0%, #FCEBD7 55%, #F6DFC3 100%)",
          }}
        >
          {/* TITLE AND CLOSE BUTTON */}

          <div className="flex items-center justify-between gap-3">
            <h2
              id="report-modal-title"
              className="
                text-[19px] font-extrabold
                text-[#493548]
                sm:text-[22px]
            "
            >
              Detalye ng Ulat
            </h2>

            <button
              type="button"
              aria-label="Isara ang ulat"
              onClick={onClose}
              className="
                flex h-9 w-9 shrink-0
                cursor-pointer items-center
                justify-center rounded-full
                border border-[#C5B3A2]
                bg-white
                text-[#493548]
                transition-all duration-200
                hover:bg-[#F4EDE5]
                active:scale-95
            "
              style={{
                padding: 0,
                boxShadow: "none",
              }}
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          {/* COLORED REPORT STATUS */}

          <div className="mt-3 flex items-center">
            <span
              className="
                inline-flex items-center
                gap-1.5 rounded-full
                px-3 py-1
                text-[12px] font-bold
                text-[#FFF9F0]
                [&>svg]:h-6 [&>svg]:w-6
            "
              style={{
                backgroundColor: cardStatusColors[reportStatus],
              }}
            >
              <ReportStatusIcon status={reportStatus} />

              {status.label}
            </span>
          </div>
        </header>

        {/* ================================== */}
        {/* SCROLLABLE REPORT CONTENT          */}
        {/* ================================== */}

        <div
          className="
            min-h-0 flex-1
            overflow-y-auto
            overscroll-contain
            bg-[#FCF8F3]
          "
        >
          {/* Report category, crops and date */}

          <section className="bg-white px-5 py-5 sm:px-6">
            <h3
              className="
                break-words
                text-[17px] font-extrabold
                leading-snug
                text-[#493548]
                sm:text-[19px]
              "
            >
              {report.title}
            </h3>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {report.crops.map((crop) => (
                <span
                  key={crop}
                  className="
                    rounded-full
                    border border-[#B5A591]
                    bg-transparent
                    px-3 py-1
                    text-[11px] font-medium
                    text-[#795D44]
                    "
                >
                  {crop}
                </span>
              ))}
            </div>

            <p className="mt-3 text-[11px] text-[#92735F]">
              Naisumite noong {formatReportDate(report.date)}
            </p>
          </section>

          {/* Existing report details and expert */}

          <ReportDetails report={report} />

          {/* Existing five-step progress timeline */}

          <ReportTimeline stage={report.stage} />
        </div>
      </div>
    </dialog>
  );
}

// REPORT CARD STATUS COLORS

const cardStatusColors: Record<ReportStatus, string> = {
  submitted: "#995344",
  reviewing: "#916A2B",
  resolved: "#4F7040",
};

// COLORED STATUS ILLUSTRATIONS

function ReportStatusIcon({ status }: { status: ReportStatus }) {
  return (
    <svg
      viewBox="0 0 84 84"
      className="h-7 w-7 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      {/* NAISUMITE */}

      {status === "submitted" && (
        <>
          <rect
            x="13"
            y="10"
            width="49"
            height="65"
            rx="6"
            fill="#C48C59"
            stroke="#E0B488"
            strokeWidth="2"
          />

          <rect x="18" y="16" width="39" height="53" rx="3" fill="#FFFDF3" />

          <rect
            x="26"
            y="5"
            width="23"
            height="14"
            rx="4"
            fill="#B1BFC5"
            stroke="#71848E"
            strokeWidth="1.5"
          />

          <path
            d="M30 8H45"
            stroke="#F1F8FA"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          <path
            d="M25 30H48M25 39H48M25 48H39M25 57H36"
            stroke="#C3B6A4"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <circle
            cx="62"
            cy="61"
            r="19"
            fill="#369DD0"
            stroke="#FFFDF8"
            strokeWidth="3"
          />

          <path
            d="M49 57L74 50L65 72L59 62Z"
            fill="#FFFFFF"
            strokeLinejoin="round"
          />

          <path d="M59 62L74 50" stroke="#88C9ED" strokeWidth="1.7" />

          <path
            d="M49 52Q54 45 62 45"
            stroke="#9BE3F5"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </>
      )}

      {/* SINUSURI */}

      {status === "reviewing" && (
        <>
          <rect
            x="12"
            y="8"
            width="48"
            height="65"
            rx="5"
            fill="#D9B88A"
            stroke="#E6C89E"
            strokeWidth="2"
          />

          <rect x="17" y="13" width="38" height="55" rx="3" fill="#FFFDF4" />

          <path
            d="M24 23H47M24 32H43M24 41H45M24 51H39M24 60H35"
            stroke="#C7B59B"
            strokeWidth="3"
            strokeLinecap="round"
          />

          <path
            d="M57 55L75 74"
            stroke="#493D35"
            strokeWidth="12"
            strokeLinecap="round"
          />

          <path
            d="M57 54L74 71"
            stroke="#D2A46D"
            strokeWidth="5"
            strokeLinecap="round"
          />

          <circle
            cx="43"
            cy="41"
            r="23"
            fill="#BBE6F2"
            fillOpacity=".75"
            stroke="#405D71"
            strokeWidth="5"
          />

          <circle cx="43" cy="41" r="19" stroke="#9CBACD" strokeWidth="2" />

          <path
            d="M28 36Q33 25 44 26"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </>
      )}

      {/* NALUTAS */}

      {status === "resolved" && (
        <>
          <circle
            cx="42"
            cy="41"
            r="34"
            fill="#326338"
            stroke="#AFD88C"
            strokeWidth="2"
          />

          <circle cx="42" cy="38" r="31" fill="#71BE57" />

          <path d="M11 38A31 31 0 0 0 73 38Q42 66 11 38Z" fill="#4A9B43" />

          <path
            d="M18 31Q24 12 43 12"
            stroke="#D0F2AF"
            strokeWidth="4"
            strokeLinecap="round"
          />

          <path
            d="M24 40L36 52L59 27"
            stroke="#397C3B"
            strokeWidth="10"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          <path
            d="M24 37L36 49L59 24"
            stroke="#FFFFFF"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
}

// INDIVIDUAL REPORT CARD

function ReportCard({
  report,
  onOpen,
}: {
  report: FarmerReport;
  onOpen: () => void;
}) {
  const reportStatus = getReportStatus(report.stage);
  const status = statusStyles[reportStatus];

  return (
    <article
      className="
        overflow-hidden
        rounded-[14px]
        border border-[#D8CBBE]
        bg-white
        shadow-[0_4px_14px_rgba(73,53,72,0.10)]
        transition-shadow duration-200
        hover:shadow-[0_6px_18px_rgba(73,53,72,0.15)]
      "
    >
      {/* COLORED STATUS HEADER */}

      <div
        className="
          flex items-center gap-2
          px-3.5 py-2
          sm:px-4
        "
        style={{
          backgroundColor: cardStatusColors[reportStatus],
        }}
      >
        <ReportStatusIcon status={reportStatus} />

        <span
          className="
            text-[12px] font-bold
            tracking-[0.01em]
            text-[#FFF9F0]
            sm:text-[13px]
          "
        >
          {status.label}
        </span>
      </div>

      {/* CLICKABLE REPORT SUMMARY */}

      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label={`Tingnan ang ulat: ${report.title}`}
        className="
          group flex w-full cursor-pointer
          items-center justify-between
          gap-3 text-left
          transition-colors
          focus-visible:outline-2
          focus-visible:outline-inset
          focus-visible:outline-[#796078]
        "
        style={{
          padding: "16px",
          border: "none",
          borderRadius: 0,
          boxShadow: "none",
          backgroundColor: "transparent",
        }}
      >
        <span className="block min-w-0 flex-1">
          {/* PROBLEM CATEGORY */}

          <span
            className="
              block break-words
              text-[15px] font-bold
              leading-snug
              text-[#493548]
              sm:text-[16px]
            "
          >
            {report.title}
          </span>

          {/* TRANSPARENT CROP PILLS */}

          <span className="mt-2.5 flex flex-wrap gap-1.5">
            {report.crops.map((crop) => (
              <span
                key={crop}
                className="
                  rounded-full
                  border border-[#B5A591]
                  bg-transparent
                  px-3 py-0.5
                  text-[#795D44]
                "
                style={{
                  fontSize: "11px",
                  lineHeight: "17px",
                  fontWeight: 500,
                }}
              >
                {crop}
              </span>
            ))}
          </span>

          {/* SUBMISSION DATE */}

          <span
            className="mt-2.5 block text-[#795D44]"
            style={{
              fontSize: "11px",
              fontWeight: 400,
              lineHeight: "16px",
            }}
          >
            {formatReportDate(report.date)}
          </span>
        </span>

        {/* CIRCULAR FIG NAVIGATION ARROW */}

        <span
          className="
            flex h-[34px] w-[34px]
            shrink-0 items-center justify-center
            rounded-full
            bg-[#493548]
            text-white
            transition-all duration-200
            group-hover:translate-x-0.5
            group-hover:bg-[#675267]
          "
          aria-hidden="true"
        >
          <ChevronRight size={19} strokeWidth={2.2} />
        </span>
      </button>
    </article>
  );
}

// EMPTY STATE ILLUSTRATION

function EmptyReportsIllustration() {
  return (
    <svg
      viewBox="0 0 120 110"
      className="mx-auto h-[100px] w-[110px]"
      aria-hidden="true"
    >
      {/* Soft background */}

      <circle cx="60" cy="54" r="44" fill="#F3E3D6" />

      {/* Report papers */}

      <rect
        x="32"
        y="19"
        width="54"
        height="72"
        rx="5"
        fill="#D9AE94"
        transform="rotate(-12 60 55)"
      />

      <rect
        x="38"
        y="17"
        width="54"
        height="72"
        rx="5"
        fill="#FFFDF8"
        stroke="#C5AB94"
        strokeWidth="1.5"
      />

      <path
        d="M49 36H79M49 47H79M49 58H70"
        stroke="#D6C5B3"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Small plant */}

      <path
        d="M28 97V64"
        stroke="#78905C"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <path d="M28 83Q11 80 13 68Q26 70 28 83Z" fill="#A4B78B" />

      <path d="M28 75Q28 62 43 59Q42 73 28 75Z" fill="#81996A" />

      <path
        d="M20 98H99"
        stroke="#C5AB94"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// MAIN PAGE

export default function FarmerReportListPage() {
  const navigate = useNavigate();

  const [filter, setFilter] = useState<ReportFilter>("all");

  const [expandedReport, setExpandedReport] = useState<string | null>(null);

  // Temporary data for development.
  // Replace this with real Supabase reports later.

  const reports = import.meta.env.DEV ? sampleReports : [];

  const selectedReport = reports.find((report) => report.id === expandedReport);

  // REPORT COUNTS

  const submittedCount = reports.filter(
    (report) => getReportStatus(report.stage) === "submitted",
  ).length;

  const reviewingCount = reports.filter(
    (report) => getReportStatus(report.stage) === "reviewing",
  ).length;

  const resolvedCount = reports.filter(
    (report) => getReportStatus(report.stage) === "resolved",
  ).length;

  // COMBINED STATISTICS AND FILTERS

  const filters: {
    value: ReportFilter;
    label: string;
    count: number;
    color: string;
  }[] = [
    {
      value: "all",
      label: "Lahat",
      count: reports.length,
      color: "#493548",
    },
    {
      value: "submitted",
      label: "Naisumite",
      count: submittedCount,
      color: cardStatusColors.submitted,
    },
    {
      value: "reviewing",
      label: "Sinusuri",
      count: reviewingCount,
      color: cardStatusColors.reviewing,
    },
    {
      value: "resolved",
      label: "Nalutas",
      count: resolvedCount,
      color: cardStatusColors.resolved,
    },
  ];

  // FILTER AND SORT REPORTS

  const filteredReports = reports
    .filter(
      (report) => filter === "all" || getReportStatus(report.stage) === filter,
    )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // EXPAND OR COLLAPSE REPORT

  function toggleReport(id: string) {
    setExpandedReport((current) => (current === id ? null : id));
  }

  // CHANGE FILTER

  function changeFilter(value: ReportFilter) {
    setFilter(value);
    setExpandedReport(null);
  }

  return (
    <div
      className="
        relative isolate min-h-screen
        overflow-x-clip
        bg-[#FFFDF8]
        text-[#493D50]
      "
    >
      {/* SUNSET PAGE BACKGROUND */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          inset-x-0 top-0 -z-10 h-[850px]
        "
        style={{
          background:
            "radial-gradient(ellipse 85% 650px at 0% 0%, rgba(255,209,139,0.78) 0%, rgba(255,226,173,0.55) 28%, rgba(255,240,212,0.28) 58%, transparent 100%)",
        }}
      />

      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute
          inset-x-0 bottom-0 -z-10 h-[850px]
        "
        style={{
          background:
            "radial-gradient(ellipse 95% 80% at 100% 100%, rgba(255,209,139,0.68) 0%, rgba(255,228,183,0.46) 28%, rgba(255,241,216,0.24) 55%, transparent 100%)",
        }}
      />

      {/* EXISTING FARMER NAVIGATION */}

      <div className="relative z-20">
        <FarmerNavigation />
      </div>

      <main
        className="
          relative z-10 mx-auto w-full
          max-w-[560px]
          px-4 pb-32 pt-8
          sm:px-6 sm:pt-10
          lg:pb-16
        "
      >
        {/* PAGE HEADER */}

        <ReportsHeader />

        {/* REPORT STATISTICS AND FILTERS */}

        <section
          aria-label="Salain ang mga ulat"
          className="
            mt-5 rounded-[13px]
            border border-[#E1D3C5]
            bg-[#F7EFE6]
            p-1.5
          "
        >
          <div className="grid grid-cols-4 gap-1">
            {filters.map((item) => {
              const selected = filter === item.value;

              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => changeFilter(item.value)}
                  className={`
                    flex min-w-0 cursor-pointer
                    flex-col items-center
                    justify-center gap-1
                    rounded-[9px]
                    transition-all duration-200
                    ${selected ? "shadow-[0_2px_8px_rgba(100,73,51,0.07)]" : ""}
                  `}
                  style={{
                    backgroundColor: selected ? "#FFFFFF" : "transparent",
                    padding: "10px 2px",
                    color: item.color,
                    border: "none",
                  }}
                >
                  {/* Report count */}

                  <span
                    className="font-extrabold tabular-nums"
                    style={{
                      fontSize: "22px",
                      lineHeight: "25px",
                    }}
                  >
                    {item.count}
                  </span>

                  {/* Filter label */}

                  <span
                    className="whitespace-nowrap"
                    style={{
                      fontSize: "10px",
                      fontWeight: selected ? 700 : 500,
                      lineHeight: "15px",
                    }}
                  >
                    {item.label}
                  </span>

                  {/* Active indicator */}

                  <span
                    className="mt-0.5 h-[3px] w-5 rounded-full"
                    style={{
                      backgroundColor: selected ? item.color : "transparent",
                    }}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* REPORT LIST */}

        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[14px] font-extrabold text-[#493548]">
              Mga Ulat
            </h2>

            <span className="text-[11px] text-[#92735F]">Pinakabago</span>
          </div>

          {/* Development preview notice */}

          {import.meta.env.DEV && (
            <p className="mb-3 text-[10px] text-[#92735F]">
              Halimbawang mga ulat lamang.
            </p>
          )}

          {/* REPORT CARDS */}

          {filteredReports.length > 0 ? (
            <div className="space-y-3">
              {filteredReports.map((report) => (
                <ReportCard
                  key={report.id}
                  report={report}
                  onOpen={() => setExpandedReport(report.id)}
                />
              ))}
            </div>
          ) : (
            /* EMPTY STATE */

            <div
              className="
                rounded-[14px]
                border border-[#D7C7B7]
                bg-white
                px-5 py-8 text-center
                shadow-[0_4px_14px_rgba(100,73,51,0.08)]
              "
            >
              <EmptyReportsIllustration />

              <h3 className="mt-3 text-[15px] font-extrabold text-[#493548]">
                {!import.meta.env.DEV
                  ? "Hindi pa konektado ang mga ulat"
                  : "Wala pang ulat dito"}
              </h3>

              <p className="mx-auto mt-2 max-w-[250px] text-[12px] leading-relaxed text-[#795D44]">
                {!import.meta.env.DEV
                  ? "Hindi pa makikita rito ang iyong mga naisumiteng ulat."
                  : filter === "all"
                    ? "Dito makikita ang iyong mga ulat at ang kanilang progreso."
                    : "Walang ulat na may ganitong kalagayan."}
              </p>
            </div>
          )}
        </section>

        {/* NEW REPORT BUTTON */}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => navigate("/farmer/report")}
            className="
              group flex min-h-[46px]
              cursor-pointer items-center
              justify-center gap-2
              rounded-full
              border border-[#587717]
              bg-[#65851D]
              px-5 py-3
              text-white
              shadow-[0_5px_14px_rgba(69,95,20,0.17)]
              transition-all duration-200
              hover:-translate-y-0.5
              hover:bg-[#587717]
              active:scale-[0.98]
            "
          >
            <Plus size={17} strokeWidth={2.3} aria-hidden="true" />

            <span
              style={{
                fontSize: "12px",
                fontWeight: 700,
              }}
            >
              Bagong Ulat
            </span>
          </button>
        </div>
      </main>

      {/* REPORT DETAILS MODAL */}

      {selectedReport && (
        <ReportModal
          key={selectedReport.id}
          report={selectedReport}
          onClose={() => setExpandedReport(null)}
        />
      )}
    </div>
  );
}
