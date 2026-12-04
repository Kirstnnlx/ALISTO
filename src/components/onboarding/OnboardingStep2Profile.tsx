import { useState, useMemo, useId, type FormEvent } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Search,
  X,
} from "lucide-react";

import { BarangaySelect } from "../auth";
import FarmLocationPicker, { type Coords } from "./FarmLocationPicker";
import { CROPS } from "../../data/crops";
import { saveOnboardingProfile } from "../../lib/services/profile";
import AlistoLoadingScreen from "../common/AlistoLoadingScreen";

import { errorClass } from "../auth/AuthStyles";

/* =========================================
   TYPES
========================================= */

type OnboardingStep2ProfileProps = {
  initialMobile?: string | null;
  initialBarangay?: string | null;
  initialCoords?: Coords;
  initialCrops?: string[];
  onBack: () => void;
  onSuccess: (savedData: {
    mobile_number: string;
    barangay: string;
    latitude: number;
    longitude: number;
    crops: string[];
  }) => void;
};

/* =========================================
   FORM STYLES
========================================= */

const fieldLabelClass =
  "mb-1.5 block text-[13px] font-semibold leading-relaxed text-alisto-primary";

const fieldInputClass =
  "h-[46px] w-full rounded-[9px] border border-[#D8CCC0] bg-white px-3.5 text-[14px] text-alisto-text placeholder:text-[#857E80] transition-colors focus:border-alisto-terracotta focus:outline-none focus:ring-2 focus:ring-alisto-terracotta/15 aria-invalid:border-alisto-danger";

const POPULAR_CROP_VALUES = [
  "palay",
  "mais",
  "talong",
  "sitaw",
  "kamatis",
  "saging",
  "mangga",
  "kamote",
];

/* =========================================
   COLORED SVG ILLUSTRATIONS
   Transparent backgrounds
========================================= */

function PhoneIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 80 80"
      className="h-[48px] w-[48px] shrink-0 sm:h-[56px] sm:w-[56px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-body`}
          x1="17"
          y1="5"
          x2="61"
          y2="75"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#78929E" />
          <stop offset=".4" stopColor="#405967" />
          <stop offset="1" stopColor="#24343D" />
        </linearGradient>

        <linearGradient
          id={`${id}-screen`}
          x1="20"
          y1="12"
          x2="58"
          y2="65"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#E1F6FF" />
          <stop offset=".5" stopColor="#9ED8ED" />
          <stop offset="1" stopColor="#53A6CA" />
        </linearGradient>

        <radialGradient id={`${id}-call`}>
          <stop stopColor="#89D979" />
          <stop offset="1" stopColor="#32934E" />
        </radialGradient>
      </defs>

      <g transform="rotate(-7 40 40)">
        {/* Phone frame */}

        <rect
          x="18"
          y="3"
          width="44"
          height="74"
          rx="9"
          fill={`url(#${id}-body)`}
          stroke="#304750"
          strokeWidth="1.4"
        />

        {/* Frame highlight */}

        <path
          d="M22 13V66"
          stroke="#A6BDC7"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Display */}

        <rect
          x="22"
          y="12"
          width="36"
          height="54"
          rx="3"
          fill={`url(#${id}-screen)`}
        />

        {/* Screen reflection */}

        <path d="M22 12H55L22 49Z" fill="#FFFFFF" opacity=".28" />

        {/* Speaker */}

        <rect x="33" y="7" width="14" height="2" rx="1" fill="#A5B7BF" />

        {/* Front camera */}

        <circle cx="51" cy="8" r="1.4" fill="#182C35" />

        {/* Call symbol */}

        <circle
          cx="40"
          cy="38"
          r="13"
          fill={`url(#${id}-call)`}
          stroke="#368B49"
        />

        <path
          d="M34 29
             C30 29 29 34 32 40
             C35 45 41 49 45 47
             L49 43L43 38L39 42
             C36 40 34 37 35 35
             L38 32Z"
          fill="#FFFFFF"
        />

        {/* Home button */}

        <circle cx="40" cy="71" r="3" fill="#B4C2C7" stroke="#83969D" />
      </g>
    </svg>
  );
}

function LocationIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 80 80"
      className="h-[48px] w-[48px] shrink-0 sm:h-[56px] sm:w-[56px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-map`}
          x1="4"
          y1="20"
          x2="72"
          y2="73"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D9ECA8" />
          <stop offset=".5" stopColor="#A6CF79" />
          <stop offset="1" stopColor="#6BA354" />
        </linearGradient>

        <linearGradient
          id={`${id}-pin`}
          x1="23"
          y1="3"
          x2="56"
          y2="53"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFAA87" />
          <stop offset=".4" stopColor="#F2765A" />
          <stop offset="1" stopColor="#C74637" />
        </linearGradient>
      </defs>

      {/* Folded map */}

      <path
        d="M4 29L26 18L52 29L76 17V65L52 77L26 65L4 76Z"
        fill={`url(#${id}-map)`}
        stroke="#7C9F5E"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />

      {/* Folded middle portion */}

      <path d="M26 18V65L52 77V29Z" fill="#E1EDB4" />

      {/* River */}

      <path
        d="M5 47L19 39L33 48L48 39L64 43L76 36"
        stroke="#87C9E1"
        strokeWidth="7"
        strokeLinejoin="round"
      />

      {/* Roads */}

      <path
        d="M6 63L25 51L45 60L73 48M13 24L31 35L58 28L70 20"
        stroke="#FFF7DD"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Map folds */}

      <path
        d="M26 18V65M52 29V77"
        stroke="#839E62"
        strokeWidth="1"
        opacity=".8"
      />

      {/* Location pin */}

      <path
        d="M40 3
           C25 3 17 13 17 26
           C17 40 40 60 40 60
           S63 40 63 26
           C63 13 55 3 40 3Z"
        fill={`url(#${id}-pin)`}
        stroke="#C45340"
        strokeWidth="1.5"
      />

      {/* Pin center */}

      <circle
        cx="40"
        cy="25"
        r="10"
        fill="#FFF9ED"
        stroke="#C85C47"
        strokeWidth="1"
      />

      {/* Pin highlight */}

      <path
        d="M23 24C23 14 30 8 38 8"
        stroke="#FFD0B5"
        strokeWidth="2.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CropsIllustration() {
  const id = useId();

  return (
    <svg
      viewBox="0 0 80 80"
      className="h-[48px] w-[48px] shrink-0 sm:h-[56px] sm:w-[56px]"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={`${id}-leaf`}
          x1="10"
          y1="7"
          x2="66"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#D1F477" />
          <stop offset=".4" stopColor="#83C746" />
          <stop offset=".75" stopColor="#4AA43E" />
          <stop offset="1" stopColor="#23753A" />
        </linearGradient>

        <radialGradient id={`${id}-soil`} cx=".4" cy=".2" r=".9">
          <stop stopColor="#C49B65" />
          <stop offset=".55" stopColor="#A27346" />
          <stop offset="1" stopColor="#684329" />
        </radialGradient>
      </defs>

      {/* Soil */}

      <path
        d="M8 67
           Q9 57 22 57
           Q31 48 42 56
           Q54 51 62 59
           Q73 59 74 68
           L67 76H15Z"
        fill={`url(#${id}-soil)`}
        stroke="#8C6038"
        strokeWidth="1.2"
      />

      {/* Soil details */}

      <g fill="#D6AE7A">
        <ellipse cx="22" cy="65" rx="3" ry="2" />
        <ellipse cx="36" cy="70" rx="2.5" ry="1.8" />
        <ellipse cx="56" cy="63" rx="3.5" ry="2" />
        <ellipse cx="65" cy="69" rx="2" ry="1.5" />
      </g>

      {/* Plant stem */}

      <path
        d="M40 66C37 46 44 29 39 8"
        stroke="#428B35"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Side stems */}

      <path
        d="M40 49L18 29M41 37L61 17"
        stroke="#579D3B"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Large left leaf */}

      <path
        d="M38 44
           C15 48 5 34 5 14
           C25 14 40 26 38 44Z"
        fill={`url(#${id}-leaf)`}
        stroke="#4B9235"
        strokeWidth="1.2"
      />

      {/* Large right leaf */}

      <path
        d="M43 32
           C42 11 57 4 76 5
           C75 24 61 37 43 32Z"
        fill={`url(#${id}-leaf)`}
        stroke="#388B36"
        strokeWidth="1.2"
      />

      {/* Young upper leaf */}

      <path
        d="M39 19
           C27 15 29 4 35 1
           C46 5 49 13 39 19Z"
        fill="#A4D94F"
        stroke="#63A43C"
      />

      {/* Natural leaf veins */}

      <g stroke="#DFF4A9" strokeWidth="1.5" strokeLinecap="round">
        <path d="M7 16L38 44" />
        <path d="M20 28L18 19M26 33L14 34" />
        <path d="M44 32L74 7" />
        <path d="M58 20L55 12M58 20L68 22" />
        <path d="M39 18L35 4" />
      </g>

      {/* Small lower leaf */}

      <path
        d="M40 57
           Q48 40 62 46
           Q59 62 40 57Z"
        fill="#80BF46"
        stroke="#4E9637"
      />

      <path d="M41 56L60 47" stroke="#DFF4A9" strokeWidth="1.2" />
    </svg>
  );
}

/* =========================================
   REUSABLE SECTION HEADER
========================================= */

function SectionHeading({
  illustration,
  title,
  description,
}: {
  illustration: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="mb-4 flex items-center gap-3">
      {illustration}

      <div className="min-w-0">
        <h2 className="font-display text-[15px] font-bold leading-snug text-alisto-primary sm:text-[17px]">
          {title}
        </h2>

        <p className="mt-1 text-[12px] leading-relaxed text-alisto-earth sm:text-[13px]">
          {description}
        </p>
      </div>
    </div>
  );
}

/* =========================================
   ONBOARDING STEP 2
========================================= */

export default function OnboardingStep2Profile({
  initialMobile = "",
  initialBarangay = "",
  initialCoords = null,
  initialCrops = [],
  onBack,
  onSuccess,
}: OnboardingStep2ProfileProps) {
  const [mobile, setMobile] = useState(initialMobile || "");

  const [barangay, setBarangay] = useState(initialBarangay || "");

  const [coords, setCoords] = useState<Coords>(initialCoords);

  const [selectedCrops, setSelectedCrops] = useState<string[]>(
    initialCrops || [],
  );

  const [cropSearch, setCropSearch] = useState("");

  const [loading, setLoading] = useState(false);

  const [formError, setFormError] = useState("");

  const [fieldErrors, setFieldErrors] = useState<{
    mobile?: string;
    barangay?: string;
    coords?: string;
    crops?: string;
  }>({});

  /* =========================================
     CROP SEARCH
  ========================================= */

  const filteredCrops = useMemo(() => {
    const query = cropSearch.trim().toLowerCase();

    if (!query) return [];

    return CROPS.filter(
      (crop) =>
        crop.label.toLowerCase().includes(query) ||
        crop.value.toLowerCase().includes(query),
    );
  }, [cropSearch]);

  const popularCrops = POPULAR_CROP_VALUES.map((value) =>
    CROPS.find((crop) => crop.value === value),
  ).filter((crop) => crop !== undefined);

  /* =========================================
     CROP SELECTION
  ========================================= */

  function toggleCrop(value: string) {
    setSelectedCrops((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );

    setFieldErrors((prev) => ({
      ...prev,
      crops: undefined,
    }));
  }

  /* =========================================
     VALIDATION & PROFILE SAVING

     Original functionality retained.
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (loading) return;

    setFormError("");

    const errors: typeof fieldErrors = {};

    const cleanMobile = mobile.replace(/\D/g, "");

    const normalizedMobile =
      cleanMobile.startsWith("63") && cleanMobile.length === 12
        ? "0" + cleanMobile.slice(2)
        : cleanMobile;

    if (!normalizedMobile) {
      errors.mobile = "Ilagay ang iyong numero ng cellphone.";
    } else if (!/^09\d{9}$/.test(normalizedMobile)) {
      errors.mobile = "Gamitin ang tamang format: 09XX XXX XXXX.";
    }

    if (!barangay) {
      errors.barangay = "Pumili ng barangay ng iyong sakahan.";
    }

    if (!coords || coords.latitude == null || coords.longitude == null) {
      errors.coords = "Ilagay ang lokasyon ng iyong sakahan.";
    }

    if (selectedCrops.length === 0) {
      errors.crops = "Pumili ng kahit isang pananim.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await saveOnboardingProfile({
        mobile: normalizedMobile,
        barangay,
        latitude: coords!.latitude,
        longitude: coords!.longitude,
        crops: selectedCrops,
      });

      if (res.error) {
        setFormError(res.error);
        return;
      }

      onSuccess({
        mobile_number: normalizedMobile,
        barangay,
        latitude: coords!.latitude,
        longitude: coords!.longitude,
        crops: selectedCrops,
      });
    } catch (err) {
      console.error(err);

      setFormError("Hindi na-save ang impormasyon. Subukan muli.");
    } finally {
      setLoading(false);
    }
  }

  /* =========================================
     FULL-SCREEN LOADING
  ========================================= */

  if (loading) {
    return (
      <AlistoLoadingScreen message="Nirerehistro ang impormasyon ng iyong sakahan..." />
    );
  }

  /* =========================================
     MAIN INTERFACE
  ========================================= */

  return (
    <div className="overflow-hidden rounded-[20px] border border-[#E5D9CE] bg-white shadow-[0_8px_30px_rgba(73,61,80,0.07)]">
      {/* =====================================
          PAGE HEADING
      ===================================== */}

      <header className="border-b border-[#EDE5DE] px-5 pb-5 pt-6 sm:px-8 sm:py-7 lg:px-10">
        <h1 className="font-display text-[clamp(24px,5.5vw,34px)] font-extrabold leading-tight tracking-tight text-alisto-primary">
          Tungkol sa Iyong Sakahan
        </h1>

        <p className="mt-2 max-w-[550px] text-[13px] leading-relaxed text-alisto-earth sm:text-[14px]">
          Ilagay ang iyong impormasyon para mas madali ka naming matulungan.
        </p>

        <p className="mt-3 text-[11px] text-alisto-muted">
          <span className="font-semibold text-alisto-danger">*</span> Kailangang
          sagutan
        </p>
      </header>

      <form onSubmit={handleSubmit} noValidate>
        {/* ===================================
            RESPONSIVE FORM LAYOUT
        =================================== */}

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr]">
          {/* =================================
              LEFT COLUMN
              Contact and farm location
          ================================= */}

          <div className="min-w-0">
            {/* ===============================
                CONTACT INFORMATION
            =============================== */}

            <section className="px-5 py-5 sm:px-8 sm:py-6 lg:px-8">
              <SectionHeading
                illustration={<PhoneIllustration />}
                title="Impormasyon sa Pakikipag-ugnayan"
                description="Para makontak ka ng tanggapan ng agrikultura."
              />

              <div>
                <label htmlFor="mobile" className={fieldLabelClass}>
                  Numero ng cellphone
                  <span className="ml-1 text-alisto-danger">*</span>
                </label>

                <input
                  id="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);

                    setFieldErrors((prev) => ({
                      ...prev,
                      mobile: undefined,
                    }));
                  }}
                  placeholder="09XX XXX XXXX"
                  aria-invalid={Boolean(fieldErrors.mobile)}
                  aria-describedby={
                    fieldErrors.mobile ? "mobile-error" : undefined
                  }
                  className={fieldInputClass}
                />

                {fieldErrors.mobile && (
                  <p id="mobile-error" role="alert" className={errorClass}>
                    <CircleAlert
                      size={14}
                      className="shrink-0"
                      aria-hidden="true"
                    />

                    {fieldErrors.mobile}
                  </p>
                )}
              </div>
            </section>

            {/* ===============================
                FARM LOCATION
            =============================== */}

            <section className="border-t border-[#EDE5DE] px-5 py-5 sm:px-8 sm:py-6 lg:px-8">
              <SectionHeading
                illustration={<LocationIllustration />}
                title="Lokasyon ng Sakahan"
                description="Ituro kung saan matatagpuan ang iyong bukid."
              />

              <div className="space-y-4">
                {/* Barangay */}

                <div>
                  <label htmlFor="barangay" className={fieldLabelClass}>
                    Barangay
                    <span className="ml-1 text-alisto-danger">*</span>
                  </label>

                  <BarangaySelect
                    value={barangay}
                    onChange={(value) => {
                      setBarangay(value);

                      setFieldErrors((prev) => ({
                        ...prev,
                        barangay: undefined,
                      }));
                    }}
                  />

                  {fieldErrors.barangay && (
                    <p role="alert" className={errorClass}>
                      <CircleAlert
                        size={14}
                        className="shrink-0"
                        aria-hidden="true"
                      />

                      {fieldErrors.barangay}
                    </p>
                  )}
                </div>

                {/* Interactive farm location map */}

                <div>
                  <p className={fieldLabelClass}>
                    Lokasyon sa Mapa
                    <span className="ml-1 text-alisto-danger">*</span>
                  </p>

                  <FarmLocationPicker
                    value={coords}
                    onChange={(value) => {
                      setCoords(value);

                      setFieldErrors((prev) => ({
                        ...prev,
                        coords: undefined,
                      }));
                    }}
                    error={fieldErrors.coords}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* =================================
              RIGHT COLUMN
              Crop selection
          ================================= */}

          <section className="min-w-0 border-t border-[#EDE5DE] px-5 py-5 sm:px-8 sm:py-6 lg:border-l lg:border-t-0 lg:px-8">
            <SectionHeading
              illustration={<CropsIllustration />}
              title="Iyong mga Pananim"
              description="Pumili ng lahat ng iyong itinatanim."
            />

            {/* ===============================
                SELECTED CROPS
            =============================== */}

            <div className="mb-5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-alisto-primary">
                  Mga napili
                  <span className="ml-1 text-alisto-danger">*</span>
                </p>

                <span
                  aria-live="polite"
                  className="shrink-0 text-[12px] font-semibold text-alisto-leaf"
                >
                  {selectedCrops.length} napili
                </span>
              </div>

              {selectedCrops.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {selectedCrops.map((value) => {
                    const crop = CROPS.find((item) => item.value === value);

                    const cropLabel = crop?.label || value;

                    return (
                      <span
                        key={value}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D9B4] bg-[#EDF4E5] py-1 pl-3 pr-1.5 text-[12px] font-semibold text-alisto-green"
                      >
                        {cropLabel}

                        <button
                          type="button"
                          onClick={() => toggleCrop(value)}
                          aria-label={`Alisin ang ${cropLabel}`}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-alisto-green transition-colors hover:bg-[#D9E8CC]"
                        >
                          <X size={14} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-[9px] border border-dashed border-[#D8CCC0] px-3 py-3">
                  <p className="text-[12px] leading-relaxed text-alisto-muted">
                    Wala ka pang napiling pananim.
                  </p>
                </div>
              )}

              {fieldErrors.crops && (
                <p role="alert" className={errorClass}>
                  <CircleAlert
                    size={14}
                    className="shrink-0"
                    aria-hidden="true"
                  />

                  {fieldErrors.crops}
                </p>
              )}
            </div>

            {/* ===============================
                CROP SEARCH
            =============================== */}

            <div className="mb-5">
              <label htmlFor="crop-search" className={fieldLabelClass}>
                Hanapin ang iyong pananim
              </label>

              <div className="relative">
                <Search
                  size={17}
                  strokeWidth={1.8}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-alisto-muted"
                  aria-hidden="true"
                />

                <input
                  id="crop-search"
                  type="text"
                  value={cropSearch}
                  onChange={(e) => setCropSearch(e.target.value)}
                  placeholder="Hal. Palay, Pechay, Kamatis"
                  autoComplete="off"
                  className="h-[46px] w-full rounded-[9px] border border-[#D8CCC0] bg-white pl-10 pr-10 text-[14px] text-alisto-text placeholder:text-[#857E80] focus:border-alisto-terracotta focus:outline-none focus:ring-2 focus:ring-alisto-terracotta/15"
                />

                {cropSearch && (
                  <button
                    type="button"
                    onClick={() => setCropSearch("")}
                    aria-label="Burahin ang hinahanap"
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-alisto-muted hover:bg-[#F1ECE7]"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Search results */}

              {cropSearch.trim() && (
                <div className="mt-2 max-h-[190px] overflow-y-auto rounded-[10px] border border-[#E2D9D0] bg-white p-2">
                  {filteredCrops.length > 0 ? (
                    <div className="space-y-1">
                      {filteredCrops.map((crop) => {
                        const isSelected = selectedCrops.includes(crop.value);

                        return (
                          <button
                            key={crop.value}
                            type="button"
                            onClick={() => toggleCrop(crop.value)}
                            aria-pressed={isSelected}
                            className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-[7px] px-3 py-2 text-left text-[12px] font-medium transition-colors ${
                              isSelected
                                ? "bg-[#EDF4E5] text-alisto-green"
                                : "text-alisto-primary hover:bg-[#F7F4F0]"
                            }`}
                          >
                            <span>{crop.label}</span>

                            <span
                              aria-hidden="true"
                              className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] border ${
                                isSelected
                                  ? "border-alisto-leaf bg-alisto-leaf text-white"
                                  : "border-[#C9B9A3] bg-white"
                              }`}
                            >
                              {isSelected && (
                                <Check size={12} strokeWidth={2.5} />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="px-3 py-4 text-center text-[12px] text-alisto-muted">
                      Walang nahanap na pananim.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* ===============================
                COMMON CROPS
            =============================== */}

            <div>
              <p className="mb-2.5 text-[12px] font-semibold text-alisto-earth">
                Mga karaniwang pananim
              </p>

              <div className="flex flex-wrap gap-2">
                {popularCrops.map((crop) => {
                  const isSelected = selectedCrops.includes(crop.value);

                  return (
                    <button
                      key={crop.value}
                      type="button"
                      onClick={() => toggleCrop(crop.value)}
                      aria-pressed={isSelected}
                      className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[8px] border px-3 py-2 text-[13px] font-medium transition-colors ${
                        isSelected
                          ? "border-alisto-leaf bg-alisto-leaf text-white"
                          : "border-[#DED5CB] bg-white text-alisto-primary hover:border-alisto-leaf hover:bg-[#F3F7EE]"
                      }`}
                    >
                      {isSelected && (
                        <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                      )}

                      {crop.label.split(" (")[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>

        {/* ===================================
            FORM ERROR
        =================================== */}

        {formError && (
          <div className="px-5 pb-4 sm:px-8">
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[9px] border border-red-200 bg-red-50 px-3 py-3 text-[12px] font-medium leading-relaxed text-alisto-danger"
            >
              <CircleAlert
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />

              {formError}
            </div>
          </div>
        )}

        {/* ===================================
            BOTTOM NAVIGATION
        =================================== */}

        <footer className="flex flex-col-reverse items-center justify-between gap-2 border-t border-[#EDE5DE] px-5 py-4 sm:flex-row sm:px-8 sm:py-5 lg:px-10">
          {/* Back button */}

          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[9px] px-4 py-2.5 text-[13px] font-semibold text-alisto-earth transition-colors hover:bg-[#F7F3EE] disabled:opacity-50 sm:w-auto"
          >
            <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
            Bumalik
          </button>

          {/* Save and continue */}

          <button
            type="submit"
            disabled={loading}
            className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[10px] bg-alisto-primary px-6 py-3 text-[14px] font-bold text-white transition-colors hover:bg-alisto-plum active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto sm:min-w-[220px]"
          >
            {loading ? "Sine-save..." : "I-save at Magpatuloy"}

            {!loading && (
              <ArrowRight
                size={17}
                strokeWidth={1.8}
                className="transition-transform group-hover:translate-x-1"
                aria-hidden="true"
              />
            )}
          </button>
        </footer>
      </form>
    </div>
  );
}
