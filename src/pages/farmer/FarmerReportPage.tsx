
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";
import { supabase } from "../../lib/supabase";
import {
  submitIncidentReport,
  type SubmitReportResult,
} from "../../lib/services/farmerReport";

type ReportCategory = "pest" | "weather" | "water" | "other";
type AssistanceType =
  | "help"
  | "inspection"
  | "information"
  | "unsure";

type ReportForm = {
  category: ReportCategory | "";
  assistance: AssistanceType | "";
  description: string;
  selectedCrops: string[];
};

type FarmerProfile = {
  crops: string[];
  barangay: string | null;
  latitude: number | null;
  longitude: number | null;
  onboarding_completed: boolean;
};

function PestIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
      <path d="M24 38V13" stroke="#557A37" strokeWidth="3" strokeLinecap="round" />
      <path d="M24 29C11 29 8 19 9 13C18 13 24 19 24 29Z" fill="#8FBF59" />
      <path d="M24 23C37 23 40 13 39 8C30 8 24 14 24 23Z" fill="#5E9C4A" />
      <ellipse cx="18" cy="25" rx="6" ry="7" fill="#B75C48" />
      <path
        d="M18 19V31M12 23L8 20M12 28L8 31M24 23L28 20M24 28L28 31"
        stroke="#7C4138"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="17" cy="23" r="1" fill="#FFF1D3" />
      <path d="M8 40H40" stroke="#9B754A" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

function WeatherDamageIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
      <path d="M13 23C7 23 6 15 12 12C14 5 26 5 29 12C38 10 42 23 33 24H13Z" fill="#A5B8C4" />
      <path d="M14 28L11 34M24 28L21 34M34 28L31 34" stroke="#6D9DB0" strokeWidth="3" strokeLinecap="round" />
      <path d="M23 43V33" stroke="#557A37" strokeWidth="3" strokeLinecap="round" />
      <path d="M23 39C13 39 12 33 12 30C19 30 23 34 23 39Z" fill="#8FBF59" />
      <path d="M23 36C32 36 35 30 35 28C28 28 23 31 23 36Z" fill="#5E9C4A" />
      <path d="M9 44H39" stroke="#A97540" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function WaterProblemIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
      <path
        d="M24 6C20 13 12 21 12 29C12 36 17 42 24 42C31 42 36 36 36 29C36 21 28 13 24 6Z"
        fill="#A8D7E3"
        stroke="#6D9DB0"
        strokeWidth="2"
      />
      <path d="M19 32C19 35 21 37 24 37" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
      <path d="M8 15C12 12 15 12 19 15M29 15C33 12 36 12 40 15" stroke="#87A85C" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function OtherProblemIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
      <circle cx="24" cy="24" r="18" fill="#F3DFCE" stroke="#C78C58" strokeWidth="2" />
      <path
        d="M18 18C18 14 21 12 25 12C30 12 33 15 33 19C33 24 26 25 25 29"
        stroke="#795D44"
        strokeWidth="3.5"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="25" cy="35" r="2" fill="#795D44" />
      <circle cx="9" cy="11" r="3" fill="#8FBF59" />
      <circle cx="39" cy="37" r="3" fill="#D9A23E" />
    </svg>
  );
}

function HelpSupportIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
      <path d="M8 27L17 20L24 24L31 20L40 27L30 38H18Z" fill="#E7B46A" />
      <path d="M8 27L18 36M40 27L30 36" stroke="#A97540" strokeWidth="3" />
      <path
        d="M24 12C20 6 11 10 13 17C15 23 24 28 24 28C24 28 33 23 35 17C37 10 28 6 24 12Z"
        fill="#8FBF59"
        stroke="#557A37"
        strokeWidth="2"
      />
    </svg>
  );
}

function InspectionIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
      <circle cx="20" cy="19" r="11" fill="#E8EDCE" stroke="#607F14" strokeWidth="3" />
      <path d="M28 28L40 40" stroke="#A97540" strokeWidth="5" strokeLinecap="round" />
      <path d="M20 25V13" stroke="#557A37" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M20 21C12 21 11 15 11 12C17 12 20 16 20 21Z" fill="#8FBF59" />
      <path d="M20 18C27 18 29 13 29 11C23 11 20 14 20 18Z" fill="#5E9C4A" />
    </svg>
  );
}

function InformationIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
      <rect x="8" y="10" width="32" height="29" rx="5" fill="#FFF0C8" stroke="#A97540" strokeWidth="2" />
      <rect x="14" y="25" width="5" height="8" rx="1.5" fill="#8FBF59" />
      <rect x="22" y="19" width="5" height="14" rx="1.5" fill="#5E9C4A" />
      <rect x="30" y="14" width="5" height="19" rx="1.5" fill="#D9A23E" />
      <path d="M14 16H19" stroke="#A97540" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function UnsureIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-8 w-8" aria-hidden="true">
      <circle cx="24" cy="24" r="18" fill="#E8EDCE" stroke="#87A85C" strokeWidth="2.5" />
      <path
        d="M17 18C17 14 20 11 25 11C30 11 33 14 33 19C33 24 25 25 25 29"
        stroke="#607F14"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="25" cy="35" r="2.5" fill="#B57624" />
    </svg>
  );
}

function FarmLocationIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-[24px] w-[24px] shrink-0" aria-hidden="true">
      <path
        d="M20 3.5C11.7 3.5 5 10.2 5 18.5C5 29 20 37 20 37S35 29 35 18.5C35 10.2 28.3 3.5 20 3.5Z"
        fill="#E6A17C"
        stroke="#B96D50"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="18.5" r="6.5" fill="#FFF8EC" stroke="#C77D57" strokeWidth="1.5" />
    </svg>
  );
}

function VerifiedLocationIcon() {
  return (
    <svg viewBox="0 0 40 40" className="h-[23px] w-[23px] shrink-0" aria-hidden="true">
      <path
        d="M20 3.5L33 9V19.5C33 28 27.5 33.5 20 37C12.5 33.5 7 28 7 19.5V9L20 3.5Z"
        fill="#DDEBCB"
        stroke="#607F14"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M13 20L18 25L27.5 15.5"
        fill="none"
        stroke="#4F751D"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const categories = [
  { value: "pest", label: "Peste / Sakit sa Pananim", Icon: PestIcon },
  { value: "weather", label: "Pinsala dahil sa Panahon", Icon: WeatherDamageIcon },
  { value: "water", label: "Problema sa Tubig / Patubig", Icon: WaterProblemIcon },
  { value: "other", label: "Iba Pang Suliranin", Icon: OtherProblemIcon },
] as const;

const assistanceOptions = [
  {
    value: "help",
    title: "Humingi ng Tulong",
    description: "Hal. kagamitan, binhi, pondo, atbp.",
    Icon: HelpSupportIcon,
  },
  {
    value: "inspection",
    title: "Magpasuri ng Problema",
    description: "Nais makipag-ugnayan sa agricultural officer",
    Icon: InspectionIcon,
  },
  {
    value: "information",
    title: "Magbigay ng Impormasyon",
    description: "Para sa monitoring at pagsubaybay",
    Icon: InformationIcon,
  },
  {
    value: "unsure",
    title: "Hindi Sigurado",
    description: "Tulungan akong matukoy ang tamang hakbang",
    Icon: UnsureIcon,
  },
] as const;

export default function FarmerReportPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [showErrors, setShowErrors] = useState(false);

  const [form, setForm] = useState<ReportForm>({
    category: "",
    assistance: "",
    description: "",
    selectedCrops: [],
  });

  const [photos, setPhotos] = useState<File[]>([]);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] =
    useState<SubmitReportResult | null>(null);

  const [cropDropdownOpen, setCropDropdownOpen] = useState(false);
  const cropDropdownRef = useRef<HTMLDivElement>(null);

  // Load the registered farmer profile
  useEffect(() => {
    let cancelled = false;

    async function loadFarmerProfile() {
      setProfileLoading(true);
      setProfileError(null);
      setProfile(null);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error(
            "Hindi makuha ang iyong account. Mangyaring mag-login muli."
          );
        }

        const { data, error } = await supabase
          .from("profiles")
          .select(
            "crops, barangay, latitude, longitude, onboarding_completed"
          )
          .eq("id", user.id)
          .single();

        if (error) {
          throw new Error(
            "Hindi makuha ang iyong nakarehistrong impormasyon."
          );
        }

        if (!data) {
          throw new Error(
            "Walang nahanap na profile para sa iyong account."
          );
        }

        if (!data.onboarding_completed) {
          throw new Error(
            "Kumpletuhin muna ang iyong profile bago gumawa ng ulat."
          );
        }

        const registeredCrops = Array.isArray(data.crops)
          ? Array.from(
            new Set(
              data.crops
                .filter(
                  (crop): crop is string =>
                    typeof crop === "string" &&
                    crop.trim().length > 0
                )
                .map((crop) => crop.trim())
            )
          )
          : [];

        const farmerProfile: FarmerProfile = {
          crops: registeredCrops,
          barangay:
            typeof data.barangay === "string"
              ? data.barangay.trim()
              : null,
          latitude:
            typeof data.latitude === "number" ? data.latitude : null,
          longitude:
            typeof data.longitude === "number" ? data.longitude : null,
          onboarding_completed: data.onboarding_completed,
        };

        if (!cancelled) {
          setProfile(farmerProfile);

          setForm((current) => ({
            ...current,
            selectedCrops: current.selectedCrops.filter((crop) =>
              registeredCrops.includes(crop)
            ),
          }));
        }
      } catch (error) {
        if (!cancelled) {
          setProfileError(
            error instanceof Error
              ? error.message
              : "May problema sa pagkuha ng iyong impormasyon."
          );
        }
      } finally {
        if (!cancelled) {
          setProfileLoading(false);
        }
      }
    }

    loadFarmerProfile();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Close crop dropdown on outside click or Escape
  useEffect(() => {
    if (!cropDropdownOpen) return;

    function handleOutsideClick(event: PointerEvent) {
      if (
        cropDropdownRef.current &&
        !cropDropdownRef.current.contains(event.target as Node)
      ) {
        setCropDropdownOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCropDropdownOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [cropDropdownOpen]);

  const hasRegisteredCrops =
    profile !== null && profile.crops.length > 0;

  const hasRegisteredLocation =
    profile !== null &&
    typeof profile.barangay === "string" &&
    profile.barangay.trim().length > 0;

  const validSelectedCrops =
    profile !== null &&
    form.selectedCrops.length > 0 &&
    form.selectedCrops.every((crop) =>
      profile.crops.includes(crop)
    );

  const canContinue =
    !profileLoading &&
    !profileError &&
    profile !== null &&
    form.category !== "" &&
    form.assistance !== "" &&
    form.description.trim().length >= 10 &&
    validSelectedCrops &&
    hasRegisteredLocation;

  const availableCrops =
    profile?.crops.filter(
      (crop) => !form.selectedCrops.includes(crop)
    ) ?? [];

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function toggleCrop(crop: string) {
    if (!profile?.crops.includes(crop)) return;

    setForm((current) => ({
      ...current,
      selectedCrops: current.selectedCrops.includes(crop)
        ? current.selectedCrops.filter((item) => item !== crop)
        : [...current.selectedCrops, crop],
    }));
  }

  function goToNextStep() {
    setShowErrors(true);

    if (!canContinue) return;

    setShowErrors(false);
    setCropDropdownOpen(false);
    setStep(2);
    scrollToTop();
  }

  function goBack() {
    if (step > 1) {
      setCropDropdownOpen(false);
      setStep((current) => current - 1);
      scrollToTop();
    }
  }

  function handlePhotoSelection(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const selectedFiles = Array.from(
      event.target.files ?? []
    ).filter((file) => file.type.startsWith("image/"));

    setPhotos((current) =>
      [...current, ...selectedFiles].slice(0, 3)
    );

    event.target.value = "";
  }

  async function handleSubmitReport() {
    if (!profile || isSubmitting) return;

    if (
      !form.category ||
      !form.assistance ||
      form.description.trim().length < 10
    ) {
      setSubmitError(
        "Pakisuri ang mga detalye ng iyong ulat bago magsumite."
      );
      scrollToTop();
      return;
    }

    if (form.selectedCrops.length === 0) {
      setSubmitError("Pumili ng kahit isang pananim.");
      scrollToTop();
      return;
    }

    if (!profile.barangay) {
      setSubmitError(
        "Walang nakarehistrong lokasyon ng sakahan sa iyong profile."
      );
      scrollToTop();
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    const { data, error } = await submitIncidentReport({
      crops: form.selectedCrops,
      problem_type: form.category,
      assistance_type: form.assistance,
      description: form.description,
      barangay: profile.barangay,
      photos,
    });

    setIsSubmitting(false);

    if (error) {
      setSubmitError(error);
      scrollToTop();
      return;
    }

    if (data) {
      setSubmissionResult(data);
      scrollToTop();
    }
  }

  // Shared full-screen loading screen
  if (profileLoading) {
    return (
      <AlistoLoadingScreen message="Inihahanda ang iyong ulat..." />
    );
  }

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-[#FFFDF8] text-[#493D50]">
      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[#FFFDF8]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[850px]"
        style={{
          background:
            "radial-gradient(ellipse 85% 650px at 0% 0%, rgba(255,209,139,0.78) 0%, rgba(255,226,173,0.55) 28%, rgba(255,240,212,0.28) 58%, transparent 100%)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[850px]"
        style={{
          background:
            "radial-gradient(ellipse 95% 80% at 100% 100%, rgba(255,209,139,0.68) 0%, rgba(255,228,183,0.46) 28%, rgba(255,241,216,0.24) 55%, transparent 100%)",
        }}
      />

      {/* Navigation */}
      <div className="relative z-20">
        <FarmerNavigation />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-[560px] px-4 pb-32 pt-8 sm:px-6 sm:pt-10 lg:pb-16">
        {/* Header */}
        <header className="mb-7">
          <h1 className="font-[family-name:var(--font-display)] text-[23px] font-extrabold leading-tight tracking-tight text-[#493D50] sm:text-[28px]">
            Mag-ulat ng Problema
          </h1>

          <p className="mt-2 max-w-[440px] text-[12px] leading-relaxed text-[#795D44] sm:text-sm">
            Ibahagi ang iyong obserbasyon upang makatulong sa agarang pagtugon.
          </p>
        </header>

        {/* Progress indicator */}
        <div
          aria-label={`Hakbang ${step} sa 3`}
          className="mb-9 px-2"
        >
          <div className="flex items-start">
            {["Detalye", "Larawan", "Kumpirma"].map(
              (label, index) => {
                const number = index + 1;
                const active = step === number;
                const completed = step > number;

                return (
                  <div
                    key={label}
                    className={`flex min-w-0 items-start ${index === 2 ? "" : "flex-1"
                      }`}
                  >
                    <div className="flex w-[64px] shrink-0 flex-col items-center gap-2 sm:w-[80px]">
                      <span
                        className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-[2px] text-base font-extrabold transition-all duration-300 sm:h-12 sm:w-12 ${completed
                            ? "border-[#607F14] bg-[#607F14] text-white shadow-[0_4px_12px_rgba(96,127,20,0.22)]"
                            : active
                              ? "border-[#607F14] bg-[#607F14] text-white shadow-[0_0_0_6px_rgba(96,127,20,0.10),0_5px_15px_rgba(96,127,20,0.22)]"
                              : "border-[#DED3C5] bg-[#FFF8F0] text-[#92774F]"
                          }`}
                      >
                        {completed ? (
                          <Check size={22} strokeWidth={2.5} />
                        ) : (
                          number
                        )}
                      </span>

                      <span
                        className={`text-center text-[11px] transition-colors sm:text-xs ${active
                            ? "font-extrabold text-[#493D50]"
                            : completed
                              ? "font-bold text-[#607F14]"
                              : "font-medium text-[#8D857C]"
                          }`}
                      >
                        {label}
                      </span>
                    </div>

                    {index < 2 && (
                      <div className="mt-[21px] min-w-0 flex-1 px-1 sm:mt-[23px]">
                        <div
                          className={`h-[3px] w-full rounded-full ${step > number
                              ? "bg-[#607F14]"
                              : "bg-[repeating-linear-gradient(to_right,#D5D0C9_0px,#D5D0C9_10px,transparent_10px,transparent_18px)]"
                            }`}
                        />
                      </div>
                    )}
                  </div>
                );
              }
            )}
          </div>
        </div>

        {/* Profile error */}
        {profileError && (
          <div
            role="alert"
            className="rounded-[12px] border-2 border-[#C9B9A3] bg-[#FFFDF7] px-5 py-7 text-center shadow-[0_4px_14px_rgba(73,61,80,0.09)]"
          >
            <p className="text-sm font-extrabold">
              Hindi makuha ang impormasyon
            </p>

            <p className="mt-2 text-xs leading-relaxed text-[#795D44]">
              {profileError}
            </p>

            <button
              type="button"
              onClick={() =>
                setReloadKey((current) => current + 1)
              }
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#607F14] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#4C6810]"
            >
              <RefreshCw size={16} />
              Subukang Muli
            </button>
          </div>
        )}

        {/* Step 1: Details */}
        {!profileError && profile && step === 1 && (
          <div className="space-y-7">
            {/* Question 1 */}
            <section>
              <h2 className="mb-3 text-[13px] font-extrabold">
                1. Ano ang nais mong iulat?
                <span className="ml-1 text-[#B75C48]">*</span>
              </h2>

              <div className="grid grid-cols-4 gap-2">
                {categories.map(({ value, label, Icon }) => {
                  const selected = form.category === value;

                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() =>
                        setForm((current) => ({
                          ...current,
                          category:
                            current.category === value
                              ? ""
                              : value,
                        }))
                      }
                      className={`group relative flex min-h-[112px] flex-col items-center justify-center gap-2 rounded-[12px] border-2 px-1.5 py-3 text-center transition-all duration-200 active:scale-[0.97] ${selected
                          ? "border-[#607F14] bg-[#E8EDCE] shadow-[0_5px_16px_rgba(96,127,20,0.20)]"
                          : "border-[#C9B9A3] bg-[#FFFDF7] shadow-[0_4px_14px_rgba(73,61,80,0.10)] hover:-translate-y-0.5 hover:border-[#607F14] hover:bg-[#F1F5E4]"
                        }`}
                    >
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#607F14] text-white">
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}

                      <Icon />

                      <span className="text-[9px] font-bold leading-[1.3] text-[#493D50] sm:text-[11px]">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {showErrors && !form.category && (
                <p className="mt-2 text-xs text-[#B75C48]">
                  Pumili ng uri ng problemang iuulat.
                </p>
              )}
            </section>

            {/* Question 2 */}
            <section>
              <h2 className="mb-3 text-[13px] font-extrabold">
                2. Anong uri ng tulong o aksyon ang kailangan mo?
                <span className="ml-1 text-[#B75C48]">*</span>
              </h2>

              <div className="space-y-2">
                {assistanceOptions.map(
                  ({ value, title, description, Icon }) => {
                    const selected = form.assistance === value;

                    return (
                      <button
                        key={value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            assistance:
                              current.assistance === value
                                ? ""
                                : value,
                          }))
                        }
                        className={`group flex w-full items-center gap-3 rounded-[12px] border-2 px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.99] ${selected
                            ? "border-[#607F14] bg-[#E8EDCE] shadow-[0_5px_16px_rgba(96,127,20,0.18)]"
                            : "border-[#C9B9A3] bg-[#FFFDF7] shadow-[0_4px_14px_rgba(73,61,80,0.09)] hover:border-[#607F14] hover:bg-[#F1F5E4]"
                          }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected
                              ? "border-[#607F14]"
                              : "border-[#C9BBA7]"
                            }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-[#607F14]" />
                          )}
                        </span>

                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F3E8D1]">
                          <Icon />
                        </span>

                        <span className="min-w-0">
                          <span className="block text-[12px] font-bold leading-tight">
                            {title}
                          </span>

                          <span className="mt-0.5 block text-[10px] leading-snug text-[#795D44]">
                            {description}
                          </span>
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              {showErrors && !form.assistance && (
                <p className="mt-2 text-xs text-[#B75C48]">
                  Piliin kung anong tulong o tugon ang kailangan mo.
                </p>
              )}
            </section>

            {/* Question 3 */}
            <section>
              <h2 className="mb-3 text-[13px] font-extrabold">
                3. Ilahad ang detalye ng iyong ulat.
                <span className="ml-1 text-[#B75C48]">*</span>
              </h2>

              <div className="relative">
                <textarea
                  value={form.description}
                  maxLength={500}
                  rows={5}
                  placeholder="Ilarawan ang iyong napansin sa pananim o sakahan. Halimbawa: May mga butas sa dahon at unti-unting nalalanta ang mga halaman."
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  className="block min-h-[150px] w-full resize-y rounded-[12px] border-2 border-[#C9B9A3] bg-[#FFFDF7] px-4 py-3.5 pb-9 text-[13px] leading-[1.65] text-[#493D50] shadow-[0_4px_14px_rgba(73,61,80,0.09)] outline-none transition-all duration-200 placeholder:text-[12px] placeholder:leading-[1.65] placeholder:text-[#A79A8C] hover:border-[#8DAA51] focus:border-[#607F14] focus:ring-2 focus:ring-[#607F14]/15 sm:text-sm"
                />

                <span className="pointer-events-none absolute bottom-3 right-3 text-[11px] text-[#92774F]">
                  {form.description.length}/500
                </span>
              </div>

              {showErrors &&
                form.description.trim().length < 10 && (
                  <p className="mt-1 text-xs text-[#B75C48]">
                    Magbigay ng hindi bababa sa 10 karakter.
                  </p>
                )}

              {/* Crops and location */}
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-2 block text-[12px] font-bold">
                    Uri ng Pananim
                    <span className="ml-1 text-[#B75C48]">*</span>
                  </label>

                  <p className="mb-2 text-[10px] leading-relaxed text-[#795D44]">
                    Piliin ang mga apektadong pananim mula sa iyong rehistradong listahan.
                  </p>

                  <div ref={cropDropdownRef} className="relative">
                    <div className="flex min-h-[50px] flex-wrap items-center gap-2 rounded-[12px] border-2 border-[#C9B9A3] bg-[#FFFDF7] px-3 py-2 shadow-[0_3px_10px_rgba(73,61,80,0.08)]">
                      {form.selectedCrops.map((crop) => (
                        <span
                          key={crop}
                          className="inline-flex min-h-[32px] items-center gap-2 rounded-full border border-[#A8BB7B] bg-[#E8EDCE] py-1 pl-3 pr-1.5 text-[12px] font-semibold text-[#405D13]"
                        >
                          <span>{crop}</span>

                          <button
                            type="button"
                            aria-label={`Alisin ang ${crop}`}
                            onClick={() => toggleCrop(crop)}
                            className="flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full border-[2px] border-white bg-[#C95656] text-white transition-colors hover:bg-[#A83E3E]"
                          >
                            <X size={11} strokeWidth={3} />
                          </button>
                        </span>
                      ))}

                      <button
                        type="button"
                        aria-expanded={cropDropdownOpen}
                        aria-controls="registered-crop-options"
                        disabled={!hasRegisteredCrops}
                        onClick={() =>
                          setCropDropdownOpen(
                            (current) => !current
                          )
                        }
                        className="inline-flex h-[24px] w-fit shrink-0 items-center gap-1 rounded-md px-0.5 text-left text-[9px] font-normal leading-none text-[#92774F]/65 transition-colors hover:text-[#607F14] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span className="whitespace-nowrap">
                          {!hasRegisteredCrops
                            ? "Walang pananim"
                            : form.selectedCrops.length > 0
                              ? "Magdagdag pa"
                              : "Pumili ng pananim"}
                        </span>

                        <ChevronDown
                          size={11}
                          className={`shrink-0 transition-transform duration-200 ${cropDropdownOpen ? "rotate-180" : ""
                            }`}
                        />
                      </button>
                    </div>

                    {cropDropdownOpen && hasRegisteredCrops && (
                      <div
                        id="registered-crop-options"
                        className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[220px] overflow-y-auto rounded-[12px] border-2 border-[#C9B9A3] bg-[#FFFDF7] p-1.5 shadow-[0_10px_24px_rgba(73,61,80,0.15)]"
                      >
                        {availableCrops.length > 0 ? (
                          availableCrops.map((crop) => (
                            <button
                              key={crop}
                              type="button"
                              onClick={() => toggleCrop(crop)}
                              className="flex w-full items-center rounded-lg px-3 py-2.5 text-left text-[12px] font-medium text-[#493D50] transition-colors hover:bg-[#E8EDCE]"
                            >
                              {crop}
                            </button>
                          ))
                        ) : (
                          <p className="px-3 py-3 text-center text-[11px] text-[#795D44]">
                            Napili na ang lahat ng pananim.
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {!hasRegisteredCrops && (
                    <p className="mt-2 text-xs text-[#B75C48]">
                      Wala pang nakarehistrong pananim sa iyong profile.
                    </p>
                  )}

                  {showErrors &&
                    hasRegisteredCrops &&
                    !validSelectedCrops && (
                      <p className="mt-2 text-xs text-[#B75C48]">
                        Pumili ng kahit isang pananim.
                      </p>
                    )}
                </div>

                {/* Registered location */}
                <div className="min-w-0">
                  <label className="mb-2 block text-[12px] font-bold">
                    Lokasyon ng Sakahan
                    <span className="ml-1 text-[#B75C48]">*</span>
                  </label>

                  <p className="mb-2 text-[10px] leading-relaxed text-[#795D44]">
                    Awtomatikong kinuha mula sa iyong rehistradong profile.
                  </p>

                  <div
                    className="flex min-h-[50px] items-center gap-3 rounded-[12px] border-2 border-[#C9B9A3] bg-[#F7F5ED] px-3.5 py-2.5 shadow-[0_3px_10px_rgba(73,61,80,0.08)]"
                    aria-label="Rehistradong lokasyon ng sakahan"
                  >
                    <FarmLocationIcon />

                    <span className="min-w-0 flex-1 break-words text-[13px] font-bold text-[#493D50]">
                      {hasRegisteredLocation
                        ? profile.barangay
                        : "Walang nakarehistrong lokasyon"}
                    </span>

                    <VerifiedLocationIcon />
                  </div>

                  <p className="mt-2 text-[10px] text-[#795D44]">
                    Hindi maaaring baguhin ang lokasyon dito.
                  </p>

                  {showErrors && !hasRegisteredLocation && (
                    <p className="mt-1 text-xs text-[#B75C48]">
                      Kailangan munang magkaroon ng nakarehistrong lokasyon.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Next button */}
            <button
              type="button"
              onClick={goToNextStep}
              className="group relative mt-2 flex min-h-[56px] w-full items-center justify-center overflow-hidden rounded-[14px] border border-[#587717] bg-[#65851D] px-5 py-3 text-white shadow-[0_5px_14px_rgba(69,95,20,0.17)] transition-all duration-200 hover:-translate-y-[2px] hover:bg-[#587717] active:scale-[0.99]"
            >
              <span className="relative flex w-full items-center justify-center gap-3">
                <span className="text-center text-[13px] font-bold sm:text-sm">
                  Susunod: Mag-upload ng Larawan
                </span>

                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 transition-transform group-hover:translate-x-1">
                  <ArrowRight size={17} strokeWidth={2.3} />
                </span>
              </span>
            </button>
          </div>
        )}

        {/* Step 2: Photo upload */}
        {!profileError && profile && step === 2 && (
          <section className="rounded-[12px] border-2 border-[#C9B9A3] bg-[#FFFDF7] p-5 shadow-[0_8px_24px_rgba(73,61,80,0.12)]">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E8EDCE]">
                <Camera size={22} className="text-[#607F14]" />
              </span>

              <div>
                <h2 className="text-lg font-extrabold">
                  Mag-upload ng Larawan
                </h2>

                <p className="text-xs text-[#795D44]">
                  Maaari kang magdagdag ng hanggang 3 larawan.
                </p>
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-[#A8BB7B] bg-[#F7F8ED] px-4 py-10 text-center transition-colors hover:border-[#607F14] hover:bg-[#EDF2DB]">
              <Camera size={30} className="text-[#607F14]" />

              <span className="text-sm font-bold">
                Pumili ng mga larawan
              </span>

              <span className="text-xs text-[#795D44]">
                JPG, PNG, o iba pang larawan
              </span>

              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={handlePhotoSelection}
              />
            </label>

            {photos.length > 0 && (
              <div className="mt-4 space-y-2">
                {photos.map((photo, index) => (
                  <div
                    key={`${photo.name}-${index}`}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#D8C5A4] bg-[#FFF1D3] px-3 py-2 text-xs"
                  >
                    <span className="min-w-0 truncate">
                      {photo.name}
                    </span>

                    <button
                      type="button"
                      aria-label={`Alisin ang ${photo.name}`}
                      onClick={() =>
                        setPhotos((current) =>
                          current.filter((_, i) => i !== index)
                        )
                      }
                      className="rounded-full p-1 transition-colors hover:bg-[#E9D7B5]"
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setStep(3);
                scrollToTop();
              }}
              className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#65851D] px-4 text-sm font-bold text-white shadow-[0_5px_14px_rgba(69,95,20,0.17)] transition-all hover:-translate-y-0.5 hover:bg-[#587717]"
            >
              Susunod: Kumpirmahin ang Ulat
              <ArrowRight size={17} />
            </button>

            <button
              type="button"
              onClick={goBack}
              className="mt-3 w-full py-2 text-sm font-semibold text-[#795D44] transition-colors hover:text-[#493D50]"
            >
              Bumalik sa Detalye
            </button>
          </section>
        )}

        {/* Step 3: Success Confirmation View */}
        {!profileError && profile && step === 3 && submissionResult && (
          <section className="rounded-[16px] border-2 border-[#607F14] bg-[#FFFDF7] p-6 text-center shadow-[0_8px_28px_rgba(96,127,20,0.18)] sm:p-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8EDCE] text-[#607F14] shadow-[0_4px_16px_rgba(96,127,20,0.25)]">
              <Check size={36} strokeWidth={3} />
            </div>

            <h2 className="text-xl font-extrabold text-[#493D50] sm:text-2xl">
              Matagumpay na Naisumite ang Ulat!
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-[#795D44] sm:text-sm">
              Ipinadala na ang iyong impormasyon sa Tanggapan ng Pagsasaka
              upang masuri at mabigyan ng kaukulang tugon.
            </p>

            {/* Reference Number Box */}
            <div className="mx-auto my-6 max-w-[360px] rounded-[12px] border-2 border-dashed border-[#A8BB7B] bg-[#F7F8ED] px-4 py-3.5 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#795D44]">
                Reference Number
              </p>
              <p className="mt-1 font-mono text-xl font-black tracking-wide text-[#405D13] sm:text-2xl">
                {submissionResult.reference_no}
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                type="button"
                onClick={() => navigate("/farmer/dashboard")}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#65851D] text-sm font-bold text-white shadow-[0_5px_14px_rgba(69,95,20,0.17)] transition-all hover:-translate-y-0.5 hover:bg-[#587717]"
              >
                Pumunta sa Dashboard
              </button>

              <button
                type="button"
                onClick={() => {
                  setForm({
                    category: "",
                    assistance: "",
                    description: "",
                    selectedCrops: [],
                  });
                  setPhotos([]);
                  setSubmissionResult(null);
                  setStep(1);
                  scrollToTop();
                }}
                className="w-full py-2.5 text-xs font-bold text-[#795D44] transition-colors hover:text-[#493D50]"
              >
                Magsumite ng Isa Pang Ulat
              </button>
            </div>
          </section>
        )}

        {/* Step 3: Confirmation Review */}
        {!profileError && profile && step === 3 && !submissionResult && (
          <section className="rounded-[12px] border-2 border-[#C9B9A3] bg-[#FFFDF7] p-5 shadow-[0_8px_24px_rgba(73,61,80,0.12)]">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E8EDCE]">
                <ShieldCheck size={23} className="text-[#607F14]" />
              </span>

              <div>
                <h2 className="text-lg font-extrabold">
                  Kumpirmahin ang Iyong Ulat
                </h2>

                <p className="text-xs text-[#795D44]">
                  Suriin muna ang mga detalye bago isumite.
                </p>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="mb-5 rounded-[12px] border-2 border-[#B75C48]/30 bg-[#FFF5F2] p-4 text-xs font-semibold leading-relaxed text-[#B75C48]"
              >
                {submitError}
              </div>
            )}

            <div className="space-y-4 text-sm">
              <div>
                <p className="text-xs text-[#92774F]">
                  Uri ng Problema
                </p>

                <p className="font-bold">
                  {
                    categories.find(
                      (item) => item.value === form.category
                    )?.label
                  }
                </p>
              </div>

              <div>
                <p className="text-xs text-[#92774F]">
                  Uri ng Tulong o Aksyon
                </p>

                <p className="font-bold">
                  {
                    assistanceOptions.find(
                      (item) => item.value === form.assistance
                    )?.title
                  }
                </p>
              </div>

              <div>
                <p className="text-xs text-[#92774F]">
                  Detalye
                </p>

                <p className="whitespace-pre-wrap leading-relaxed">
                  {form.description}
                </p>
              </div>

              <div>
                <p className="mb-2 text-xs text-[#92774F]">
                  Mga Apektadong Pananim
                </p>

                <div className="flex flex-wrap gap-2">
                  {form.selectedCrops.map((crop) => (
                    <span
                      key={crop}
                      className="rounded-full border border-[#A8BB7B] bg-[#E8EDCE] px-3 py-1.5 text-xs font-bold text-[#405D13]"
                    >
                      {crop}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-[#92774F]">
                  Lokasyon ng Sakahan
                </p>

                <p className="flex items-center gap-2 font-bold">
                  <FarmLocationIcon />
                  {profile.barangay}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#92774F]">
                  Mga Larawan
                </p>

                <p className="font-bold">
                  {photos.length > 0
                    ? `${photos.length} larawan na ilalakip`
                    : "Walang inilakip na larawan (opsyonal)"}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitReport}
              className="mt-6 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[14px] bg-[#65851D] text-sm font-bold text-white shadow-[0_5px_14px_rgba(69,95,20,0.17)] transition-all hover:-translate-y-0.5 hover:bg-[#587717] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw size={17} className="animate-spin" />
                  Ipinapasa ang Ulat...
                </>
              ) : (
                <>
                  <Check size={18} strokeWidth={2.5} />
                  Isumite ang Ulat
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={goBack}
              className="mt-3 w-full py-2 text-sm font-semibold text-[#795D44] transition-colors hover:text-[#493D50] disabled:opacity-50"
            >
              Bumalik sa Larawan
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
