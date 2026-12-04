import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Pencil,
  RefreshCw,
  X,
} from "lucide-react";

import FarmerReportCamera from "../../components/farmer/FarmerReportCamera";
import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";
import ReportIllustration from "../../components/farmer/ReportIllustration";

import { supabase } from "../../lib/supabase";

import {
  submitIncidentReport,
  saveReportDraft,
  getReportDraft,
  clearReportDraft,
  type SubmitReportResult,
} from "../../lib/services/farmer";

type ReportCategory = "pest" | "weather" | "water" | "other";

type AssistanceType = "help" | "inspection" | "information" | "unsure";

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

// CATEGORY ICONS

function PestIcon() {
  return (
    <ReportIllustration name="pest" className="h-12 w-12 sm:h-14 sm:w-14" />
  );
}

function WeatherDamageIcon() {
  return (
    <ReportIllustration name="weather" className="h-12 w-12 sm:h-14 sm:w-14" />
  );
}

function WaterProblemIcon() {
  return (
    <ReportIllustration name="water" className="h-12 w-12 sm:h-14 sm:w-14" />
  );
}

function OtherProblemIcon() {
  return (
    <ReportIllustration name="other" className="h-12 w-12 sm:h-14 sm:w-14" />
  );
}

// ASSISTANCE ICONS

function HelpSupportIcon() {
  return (
    <ReportIllustration
      name="help"
      className="h-11 w-11 shrink-0 sm:h-12 sm:w-12"
    />
  );
}

function InspectionIcon() {
  return (
    <ReportIllustration
      name="inspection"
      className="h-11 w-11 shrink-0 sm:h-12 sm:w-12"
    />
  );
}

function InformationIcon() {
  return (
    <ReportIllustration
      name="information"
      className="h-11 w-11 shrink-0 sm:h-12 sm:w-12"
    />
  );
}

function UnsureIcon() {
  return (
    <ReportIllustration
      name="unsure"
      className="h-11 w-11 shrink-0 sm:h-12 sm:w-12"
    />
  );
}

// LOCATION ICONS

function FarmLocationIcon() {
  return <ReportIllustration name="location" className="h-8 w-8 shrink-0" />;
}

function VerifiedLocationIcon() {
  return (
    <ReportIllustration name="verified-location" className="h-7 w-7 shrink-0" />
  );
}

// COLORED PHOTO ICON FOR CONFIRMATION

function ReviewPhotoIcon() {
  return (
    <svg
      viewBox="0 0 84 84"
      className="h-10 w-10 shrink-0"
      aria-hidden="true"
      fill="none"
    >
      {/* Soft shadow */}
      <ellipse cx="42" cy="77" rx="27" ry="4" fill="#D8C9B8" opacity=".6" />

      {/* Back photograph */}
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

      {/* Front photograph */}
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

      {/* Bright blue sky */}
      <rect x="14" y="14" width="45" height="46" rx="2" fill="#A8DCF2" />

      {/* Golden sun */}
      <circle cx="26" cy="26" r="7" fill="#FFD15A" />

      {/* Distant hills */}
      <path d="M14 48L29 33L43 46L50 36L59 46V60H14Z" fill="#91C46B" />

      {/* Agricultural fields */}
      <path d="M14 54L28 43L40 51L50 44L59 51V60H14Z" fill="#4C984B" />

      {/* Field details */}
      <path
        d="M19 57L30 50M35 59L46 52"
        stroke="#B3D883"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Photograph caption */}
      <path
        d="M25 67H48"
        stroke="#C7B39E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// POLAROID PHOTO PREVIEW FOR STEP 3

function ReviewPhoto({ photo, index }: { photo: File; index: number }) {
  const [previewUrl, setPreviewUrl] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    const reader = new FileReader();

    reader.onload = () => {
      if (!cancelled && typeof reader.result === "string") {
        setPreviewUrl(reader.result);
      }
    };

    reader.readAsDataURL(photo);

    return () => {
      cancelled = true;
    };
  }, [photo]);

  return (
    <div
      className="
        min-w-0 rounded-lg
        border border-[#DDCFC1]
        bg-white p-1.25
      "
    >
      <div
        className="
          aspect-square overflow-hidden
          rounded-sm bg-[#F5EEE6]
        "
      >
        {previewUrl && (
          <img
            src={previewUrl}
            alt={`Inilakip na larawan ${index + 1}`}
            className="block h-full w-full object-cover"
          />
        )}
      </div>

      <p
        className="
          py-2 text-center text-[10px]
          font-medium text-[#795D44]
          sm:text-[11px]
        "
      >
        Larawan {index + 1}
      </p>
    </div>
  );
}

// REPORT CATEGORIES

const categories = [
  {
    value: "pest",
    label: "Peste / Sakit sa Pananim",
    Icon: PestIcon,
  },
  {
    value: "weather",
    label: "Pinsala dahil sa Panahon",
    Icon: WeatherDamageIcon,
  },
  {
    value: "water",
    label: "Problema sa Tubig / Patubig",
    Icon: WaterProblemIcon,
  },
  {
    value: "other",
    label: "Iba Pang Suliranin",
    Icon: OtherProblemIcon,
  },
] as const;

// ASSISTANCE OPTIONS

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

// MAIN REPORT PAGE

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

  const [draftOwnerId, setDraftOwnerId] = useState<string | null>(null);

  const [draftReady, setDraftReady] = useState(false);

  const [draftStatus, setDraftStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");

  // LOAD REGISTERED FARMER PROFILE

  useEffect(() => {
    let cancelled = false;

    async function loadFarmerProfile() {
      setProfileLoading(true);
      setDraftReady(false);
      setProfileError(null);
      setProfile(null);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error(
            "Hindi makuha ang iyong account. Mangyaring mag-login muli.",
          );
        }

        const { data, error } = await supabase
          .from("profiles")
          .select("crops, barangay, latitude, longitude, onboarding_completed")
          .eq("id", user.id)
          .single();

        if (error) {
          throw new Error("Hindi makuha ang iyong nakarehistrong impormasyon.");
        }

        if (!data) {
          throw new Error("Walang nahanap na profile para sa iyong account.");
        }

        if (!data.onboarding_completed) {
          throw new Error(
            "Kumpletuhin muna ang iyong profile bago gumawa ng ulat.",
          );
        }

        const registeredCrops = Array.isArray(data.crops)
          ? Array.from(
              new Set(
                data.crops
                  .filter(
                    (crop): crop is string =>
                      typeof crop === "string" && crop.trim().length > 0,
                  )
                  .map((crop) => crop.trim()),
              ),
            )
          : [];

        const farmerProfile: FarmerProfile = {
          crops: registeredCrops,

          barangay:
            typeof data.barangay === "string" ? data.barangay.trim() : null,

          latitude: typeof data.latitude === "number" ? data.latitude : null,

          longitude: typeof data.longitude === "number" ? data.longitude : null,

          onboarding_completed: data.onboarding_completed,
        };

        if (!cancelled) {
          setProfile(farmerProfile);
          setDraftOwnerId(user.id);

          try {
            const draft = await getReportDraft(user.id);

            if (cancelled) return;

            if (draft) {
              const restoredCrops = draft.form.selectedCrops.filter((crop) =>
                registeredCrops.includes(crop),
              );

              const restoredForm = {
                ...draft.form,
                selectedCrops: restoredCrops,
              };

              setForm(restoredForm);
              setPhotos(draft.photos.slice(0, 3));

              const validDetails =
                restoredForm.category !== "" &&
                restoredForm.assistance !== "" &&
                restoredForm.description.trim().length >= 10 &&
                restoredCrops.length > 0 &&
                Boolean(farmerProfile.barangay);

              const restoredStep =
                draft.step === 2 || draft.step === 3 ? draft.step : 1;

              setStep(validDetails ? restoredStep : 1);
              setDraftStatus("saved");
            }

            setDraftReady(true);
          } catch (error) {
            if (!cancelled) {
              console.error("Failed to restore report draft:", error);

              setDraftStatus("error");
            }
          }
        }
      } catch (error) {
        if (!cancelled) {
          setProfileError(
            error instanceof Error
              ? error.message
              : "May problema sa pagkuha ng iyong impormasyon.",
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

  // CLOSE CROP DROPDOWN ON OUTSIDE CLICK OR ESCAPE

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

  // AUTOMATICALLY SAVE UNFINISHED REPORT

  useEffect(() => {
    if (
      !draftOwnerId ||
      !draftReady ||
      profileLoading ||
      profileError ||
      submissionResult ||
      isSubmitting
    ) {
      return;
    }

    let active = true;

    const ownerId = draftOwnerId;

    const hasDraftWork =
      form.category !== "" ||
      form.assistance !== "" ||
      form.description.trim() !== "" ||
      form.selectedCrops.length > 0 ||
      photos.length > 0 ||
      step > 1;

    async function persistDraft() {
      try {
        if (!hasDraftWork) {
          await clearReportDraft(ownerId);

          if (active) {
            setDraftStatus("idle");
          }

          return;
        }

        setDraftStatus("saving");

        await saveReportDraft(ownerId, {
          step,
          form,
          photos,
          updatedAt: Date.now(),
        });

        if (active) {
          setDraftStatus("saved");
        }
      } catch (error) {
        console.error("Failed to save report draft:", error);

        if (active) {
          setDraftStatus("error");
        }
      }
    }

    void persistDraft();

    return () => {
      active = false;
    };
  }, [
    draftOwnerId,
    draftReady,
    profileLoading,
    profileError,
    form,
    photos,
    step,
    submissionResult,
    isSubmitting,
  ]);

  // VALIDATION

  const hasRegisteredCrops = profile !== null && profile.crops.length > 0;

  const hasRegisteredLocation =
    profile !== null &&
    typeof profile.barangay === "string" &&
    profile.barangay.trim().length > 0;

  const validSelectedCrops =
    profile !== null &&
    form.selectedCrops.length > 0 &&
    form.selectedCrops.every((crop) => profile.crops.includes(crop));

  const canContinue =
    !profileLoading &&
    !profileError &&
    profile !== null &&
    form.category !== "" &&
    form.assistance !== "" &&
    form.description.trim().length >= 10 &&
    validSelectedCrops &&
    hasRegisteredLocation;

  // SELECTED REPORT INFORMATION

  const selectedCategory = categories.find(
    (item) => item.value === form.category,
  );

  const selectedAssistance = assistanceOptions.find(
    (item) => item.value === form.assistance,
  );

  const SelectedCategoryIcon = selectedCategory?.Icon;

  const SelectedAssistanceIcon = selectedAssistance?.Icon;

  function scrollToTop() {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // CROP SELECTION

  function toggleCrop(crop: string) {
    if (!profile?.crops.includes(crop)) return;

    setForm((current) => ({
      ...current,

      selectedCrops: current.selectedCrops.includes(crop)
        ? current.selectedCrops.filter((item) => item !== crop)
        : [...current.selectedCrops, crop],
    }));
  }

  // STEP NAVIGATION

  function goToNextStep() {
    setShowErrors(true);

    if (!canContinue) return;

    setShowErrors(false);
    setCropDropdownOpen(false);
    setStep(2);
    scrollToTop();
  }

  function goBack() {
    if (isSubmitting) return;

    if (step > 1) {
      setCropDropdownOpen(false);
      setStep((current) => current - 1);
      scrollToTop();
    }
  }

  // EDIT REPORT DETAILS FROM STEP 3

  function editReportDetails() {
    if (isSubmitting) return;

    setShowErrors(false);
    setCropDropdownOpen(false);
    setSubmitError(null);
    setStep(1);

    scrollToTop();
  }

  // EDIT ATTACHED PHOTOS FROM STEP 3

  function editReportPhotos() {
    if (isSubmitting) return;

    setSubmitError(null);
    setStep(2);

    scrollToTop();
  }

  // SUBMIT REPORT

  async function handleSubmitReport() {
    if (!profile || isSubmitting) return;

    if (
      !form.category ||
      !form.assistance ||
      form.description.trim().length < 10
    ) {
      setSubmitError("Pakisuri ang mga detalye ng iyong ulat bago magsumite.");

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
        "Walang nakarehistrong lokasyon ng sakahan sa iyong profile.",
      );

      scrollToTop();
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const { data, error } = await submitIncidentReport({
        crops: form.selectedCrops,
        problem_type: form.category,
        assistance_type: form.assistance,
        description: form.description,
        barangay: profile.barangay,
        photos,
      });

      if (error) {
        setSubmitError(error);
        scrollToTop();
        return;
      }

      if (data) {
        setSubmissionResult(data);
        setDraftStatus("idle");

        if (draftOwnerId) {
          try {
            await clearReportDraft(draftOwnerId);
          } catch (error) {
            console.error("Failed to clear submitted draft:", error);

            setDraftStatus("error");
          }
        }

        scrollToTop();
      }
    } catch {
      setSubmitError("Hindi naipasa ang ulat. Pakisubukang muli.");

      scrollToTop();
    } finally {
      setIsSubmitting(false);
    }
  }

  // FULL-SCREEN LOADING

  if (profileLoading) {
    return (
      <AlistoLoadingScreen message="Inihahanda ang form ng iyong ulat..." />
    );
  }

  return (
    <div className="relative isolate min-h-screen overflow-x-clip bg-[#FFFDF8] text-alisto-primary">
      {/* BACKGROUND */}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[#FFFDF8]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-212.5"
        style={{
          background:
            "radial-gradient(ellipse 85% 650px at 0% 0%, rgba(255,209,139,0.78) 0%, rgba(255,226,173,0.55) 28%, rgba(255,240,212,0.28) 58%, transparent 100%)",
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-212.5"
        style={{
          background:
            "radial-gradient(ellipse 95% 80% at 100% 100%, rgba(255,209,139,0.68) 0%, rgba(255,228,183,0.46) 28%, rgba(255,241,216,0.24) 55%, transparent 100%)",
        }}
      />

      {/* NAVIGATION */}

      <div className="relative z-20">
        <FarmerNavigation />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-140 px-4 pb-32 pt-8 sm:px-6 sm:pt-10 lg:pb-16">
        {/* PAGE HEADER */}

        <header className="mb-7">
          <h1
            className="
      font-display
      text-[23px] font-extrabold
      leading-tight tracking-tight
      text-alisto-primary
      sm:text-[28px]
    "
          >
            Mag-ulat ng Problema
          </h1>

          <p className="mt-2 max-w-110 text-[12px] leading-relaxed text-[#795D44] sm:text-sm">
            Ibahagi ang iyong obserbasyon upang makatulong sa agarang pagtugon.
          </p>

          {/* AUTOMATIC DRAFT STATUS */}

          {!submissionResult && (
            <div role="status" aria-live="polite" className="mt-2">
              {/* SAVING */}

              {draftStatus === "saving" && (
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#92735F]">
                  <RefreshCw
                    size={11}
                    className="animate-spin"
                    aria-hidden="true"
                  />

                  <span>Sine-save ang ulat...</span>
                </div>
              )}

              {/* SUCCESSFULLY SAVED */}

              {draftStatus === "saved" && (
                <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#657D46]">
                  <Check size={12} strokeWidth={2} aria-hidden="true" />

                  <span>Nai-save sa device</span>
                </div>
              )}

              {/* SAVE ERROR */}

              {draftStatus === "error" && (
                <p className="text-[11px] leading-relaxed text-[#A44B40]">
                  Hindi awtomatikong na-save ang ulat. Huwag munang umalis sa
                  pahina.
                </p>
              )}
            </div>
          )}

          {/* DRAFT CLEANUP ERROR */}

          {submissionResult && draftStatus === "error" && (
            <p
              role="alert"
              className="mt-2 text-[11px] leading-relaxed text-[#A44B40]"
            >
              Naisumite ang ulat, ngunit hindi nabura ang kopya sa device.
            </p>
          )}
        </header>

        {/* PROGRESS INDICATOR */}

        <div aria-label={`Hakbang ${step} sa 3`} className="mb-9 px-2">
          <div className="flex items-start">
            {["Detalye", "Larawan", "Kumpirma"].map((label, index) => {
              const number = index + 1;
              const active = step === number;
              const completed = step > number;

              return (
                <div
                  key={label}
                  className={`flex min-w-0 items-start ${
                    index === 2 ? "" : "flex-1"
                  }`}
                >
                  <div className="flex w-16 shrink-0 flex-col items-center gap-2 sm:w-20">
                    <span
                      className={`relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-2 text-base font-extrabold transition-all duration-300 sm:h-12 sm:w-12 ${
                        completed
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
                      className={`text-center text-[11px] transition-colors sm:text-xs ${
                        active
                          ? "font-extrabold text-alisto-primary"
                          : completed
                            ? "font-bold text-[#607F14]"
                            : "font-medium text-[#8D857C]"
                      }`}
                    >
                      {label}
                    </span>
                  </div>

                  {index < 2 && (
                    <div className="mt-5.25 min-w-0 flex-1 px-1 sm:mt-5.75">
                      <div
                        className={`h-0.75 w-full rounded-full ${
                          step > number
                            ? "bg-[#607F14]"
                            : "bg-[repeating-linear-gradient(to_right,#D5D0C9_0px,#D5D0C9_10px,transparent_10px,transparent_18px)]"
                        }`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* PROFILE ERROR */}

        {profileError && (
          <div
            role="alert"
            className="rounded-xl border-2 border-[#C9B9A3] bg-alisto-bubble-bg px-5 py-7 text-center shadow-[0_4px_14px_rgba(73,61,80,0.09)]"
          >
            <p className="text-sm font-extrabold">
              Hindi makuha ang impormasyon
            </p>

            <p className="mt-2 text-xs leading-relaxed text-[#795D44]">
              {profileError}
            </p>

            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              className="mt-5 inline-flex items-center justify-center gap-2 rounded-full bg-[#607F14] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#4C6810]"
            >
              <RefreshCw size={16} />
              Subukang Muli
            </button>
          </div>
        )}

        {/* ====================================== */}
        {/* STEP 1: REPORT DETAILS                 */}
        {/* ====================================== */}

        {!profileError && profile && step === 1 && (
          <div className="space-y-7">
            {/* QUESTION 1 */}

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

                          category: current.category === value ? "" : value,
                        }))
                      }
                      className={`group relative flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border-2 px-1.5 py-3 text-center transition-all duration-200 active:scale-[0.97] ${
                        selected
                          ? "border-[#607F14] bg-[#E8EDCE] shadow-[0_5px_16px_rgba(96,127,20,0.20)]"
                          : "border-[#C9B9A3] bg-alisto-bubble-bg shadow-[0_4px_14px_rgba(73,61,80,0.10)] hover:-translate-y-0.5 hover:border-[#607F14] hover:bg-[#F1F5E4]"
                      }`}
                    >
                      {selected && (
                        <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#607F14] text-white">
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}

                      <Icon />

                      <span className="text-[9px] font-bold leading-[1.3] text-alisto-primary sm:text-[11px]">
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

            {/* QUESTION 2 */}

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
                              current.assistance === value ? "" : value,
                          }))
                        }
                        className={`group flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all duration-200 active:scale-[0.99] ${
                          selected
                            ? "border-[#607F14] bg-[#E8EDCE] shadow-[0_5px_16px_rgba(96,127,20,0.18)]"
                            : "border-[#C9B9A3] bg-alisto-bubble-bg shadow-[0_4px_14px_rgba(73,61,80,0.09)] hover:border-[#607F14] hover:bg-[#F1F5E4]"
                        }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            selected ? "border-[#607F14]" : "border-[#C9BBA7]"
                          }`}
                        >
                          {selected && (
                            <span className="h-2 w-2 rounded-full bg-[#607F14]" />
                          )}
                        </span>

                        <span className="flex shrink-0 items-center justify-center">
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
                  },
                )}
              </div>

              {showErrors && !form.assistance && (
                <p className="mt-2 text-xs text-[#B75C48]">
                  Piliin kung anong tulong o tugon ang kailangan mo.
                </p>
              )}
            </section>

            {/* QUESTION 3 */}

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
                  className="block min-h-37.5 w-full resize-y rounded-xl border-2 border-[#C9B9A3] bg-alisto-bubble-bg px-4 py-3.5 pb-9 text-[13px] leading-[1.65] text-alisto-primaryimary shadow-[0_4px_14px_rgba(73,61,80,0.09)] outline-none transition-all duration-200 placeholder:text-[12px] placeholder:leading-[1.65] placeholder:text-[#A79A8C] hover:border-[#8DAA51] focus:border-[#607F14] focus:ring-2 focus:ring-[#607F14]/15 sm:text-sm"
                />

                <span className="pointer-events-none absolute bottom-3 right-3 text-[11px] text-[#92774F]">
                  {form.description.length}/500
                </span>
              </div>

              {showErrors && form.description.trim().length < 10 && (
                <p className="mt-1 text-xs text-[#B75C48]">
                  Magbigay ng hindi bababa sa 10 karakter.
                </p>
              )}

              {/* CROPS AND LOCATION */}

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* CROP SELECTOR */}

                <div className="min-w-0">
                  <label className="mb-2 block text-[12px] font-bold">
                    Uri ng Pananim
                    <span className="ml-1 text-[#B75C48]">*</span>
                  </label>

                  <p className="mb-2 text-[10px] leading-relaxed text-[#795D44]">
                    Piliin ang mga apektadong pananim mula sa iyong rehistradong
                    listahan.
                  </p>

                  <div ref={cropDropdownRef} className="relative">
                    {/* SELECTED CROPS */}

                    <div
                      className={`flex min-h-12.5 flex-wrap items-center gap-2 rounded-xlder bg-white px-3 py-2 transition-colors ${
                        cropDropdownOpen
                          ? "border-[#98A47B]"
                          : "border-[#D6C8B9]"
                      }`}
                    >
                      {form.selectedCrops.map((crop) => (
                        <span
                          key={crop}
                          className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-full border border-[#CCD8BC] bg-[#E9EFDF] py-0.5 pl-3 pr-1 text-[12px] font-semibold text-[#4F6538]"
                        >
                          <span className="min-w-0 wrap-break-wordword capitalize">
                            {crop}
                          </span>

                          <button
                            type="button"
                            aria-label={`Alisin ang ${crop}`}
                            onClick={() => toggleCrop(crop)}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#4F6538] transition-colors hover:bg-[#D6E2C8] focus-visible:outline-2 focus-visible:outline-[#657D46]"
                          >
                            <X size={14} strokeWidth={2} aria-hidden="true" />
                          </button>
                        </span>
                      ))}

                      {/* DROPDOWN TRIGGER */}

                      <button
                        type="button"
                        aria-expanded={cropDropdownOpen}
                        aria-controls={
                          cropDropdownOpen && hasRegisteredCrops
                            ? "registered-crop-options"
                            : undefined
                        }
                        disabled={!hasRegisteredCrops}
                        onClick={() =>
                          setCropDropdownOpen((current) => !current)
                        }
                        className="flex min-h-9 min-w-27.5 flex-1 items-center justify-between gap-2 rounded-md px-1 text-left transition-colors hover:text-[#4F6538] focus-visible:outline-2 focus-visible:outline-[#657D46] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <span
                          className={`leading-tight ${
                            !hasRegisteredCrops
                              ? "text-[12px] font-medium text-[#756353]"
                              : form.selectedCrops.length > 0
                                ? "text-[10px] font-medium text-[#756353] opacity-55"
                                : "text-[12px] font-medium text-[#756353]"
                          }`}
                        >
                          {!hasRegisteredCrops
                            ? "Walang pananim"
                            : form.selectedCrops.length > 0
                              ? "Magdagdag pa"
                              : "Pumili ng pananim"}
                        </span>

                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          className={`shrink-0 transition-transform duration-200 ${
                            cropDropdownOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                    </div>

                    {/* REGISTERED CROP CHECKLIST */}

                    {cropDropdownOpen && hasRegisteredCrops && (
                      <div
                        id="registered-crop-options"
                        className="mt-2 overflow-hidden rounded-xl border border-[#D6C8B9] bg-white"
                      >
                        <div
                          role="group"
                          aria-label="Mga nakarehistrong pananim"
                          className="max-h-55e-y-1 overflow-y-auto p-1.5"
                        >
                          {profile.crops.map((crop) => {
                            const selected = form.selectedCrops.includes(crop);

                            return (
                              <label
                                key={crop}
                                className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-[13px] transition-colors ${
                                  selected
                                    ? "bg-[#F0F4EA] font-semibold text-[#4F6538]"
                                    : "bg-white font-medium text-alisto-primary hover:bg-[#F0F4EA]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={selected}
                                  onChange={() => toggleCrop(crop)}
                                  className="h-5 w-5 shrink-0 cursor-pointer accent-[#657D46] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#657D46]"
                                />

                                <span className="min-w-0 wrap-break-word capitalize">
                                  {crop}
                                </span>
                              </label>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-[#E5DCD0] px-3 py-2">
                          <span
                            aria-live="polite"
                            className="text-[12px] font-medium text-[#756353]"
                          >
                            {form.selectedCrops.length} napili
                          </span>

                          <button
                            type="button"
                            onClick={() => setCropDropdownOpen(false)}
                            className="min-h-10nded-lg bg-[#657D46] px-4 py-2 text-[12px] font-bold text-white transition-colors hover:bg-[#4F6538] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#657D46]"
                          >
                            Tapos na
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {!hasRegisteredCrops && (
                    <p className="mt-2 text-xs text-[#B75C48]">
                      Wala pang nakarehistrong pananim sa iyong profile.
                    </p>
                  )}

                  {showErrors && hasRegisteredCrops && !validSelectedCrops && (
                    <p className="mt-2 text-xs text-[#B75C48]">
                      Pumili ng kahit isang pananim.
                    </p>
                  )}
                </div>

                {/* REGISTERED LOCATION */}

                <div className="min-w-0">
                  <label className="mb-2 block text-[12px] font-bold">
                    Lokasyon ng Sakahan
                    <span className="ml-1 text-[#B75C48]">*</span>
                  </label>

                  <p className="mb-2 text-[10px] leading-relaxed text-[#795D44]">
                    Awtomatikong kinuha mula sa iyong rehistradong profile.
                  </p>

                  <div
                    className="flex min-h-12.5 items-center gap-3 rounded-xl border-2 border-[#C9B9A3] bg-[#F7F5ED] px-3.5 py-2.5 shadow-[0_3px_10px_rgba(73,61,80,0.08)]"
                    aria-label="Rehistradong lokasyon ng sakahan"
                  >
                    <FarmLocationIcon />

                    <span className="min-w-0 flex-1 wrap-break-word text-[13px] font-bold text-alisto-primary">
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

            {/* NEXT BUTTON */}

            <button
              type="button"
              onClick={goToNextStep}
              className="group relative mt-2 flex min-h-14 w-full items-center justify-center overflow-hidden rounded-[14px] border border-[#587717] bg-[#65851D] px-5 py-3 text-white shadow-[0_5px_14px_rgba(69,95,20,0.17)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#587717] active:scale-[0.99]"
            >
              <span className="relative flex w-full items-center justify-center gap-3">
                <span className="text-center text-[13px] font-bold sm:text-sm">
                  Susunod: Kunan ng Larawan
                </span>

                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/15 transition-transform group-hover:translate-x-1">
                  <ArrowRight size={17} strokeWidth={2.3} />
                </span>
              </span>
            </button>
          </div>
        )}

        {/* ====================================== */}
        {/* STEP 2: CAMERA CAPTURE                 */}
        {/* ====================================== */}

        {!profileError && profile && step === 2 && (
          <FarmerReportCamera
            photos={photos}
            setPhotos={setPhotos}
            onNext={() => {
              setStep(3);
              scrollToTop();
            }}
            onBack={goBack}
          />
        )}

        {/* ====================================== */}
        {/* STEP 3: SUCCESS CONFIRMATION           */}
        {/* ====================================== */}

        {!profileError && profile && step === 3 && submissionResult && (
          <section className="rounded-2xl border-2 border-[#607F14] bg-alisto-bubble-bg p-6 text-center shadow-[0_8px_28px_rgba(96,127,20,0.18)] sm:p-8">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#E8EDCE] text-[#607F14] shadow-[0_4px_16px_rgba(96,127,20,0.25)]">
              <Check size={36} strokeWidth={3} />
            </div>

            <h2 className="text-xl font-extrabold text-alisto-primary sm:text-2xl">
              Matagumpay na Naisumite ang Ulat!
            </h2>

            <p className="mt-2 text-xs leading-relaxed text-[#795D44] sm:text-sm">
              Ipinadala na ang iyong impormasyon sa Tanggapan ng Pagsasaka upang
              masuri at mabigyan ng kaukulang tugon.
            </p>

            {/* REFERENCE NUMBER */}

            <div className="mx-auto my-6 max-w-90 rounded-xl border-2 border-dashed border-[#A8BB7B] bg-[#F7F8ED] px-4 py-3.5 text-center">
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
                className="flex min-h-12.5 w-full items-center justify-center gap-2 rounded-[14px] bg-[#65851D] text-sm font-bold text-white shadow-[0_5px_14px_rgba(69,95,20,0.17)] transition-all hover:-translate-y-0.5 hover:bg-[#587717]"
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
                  setSubmitError(null);
                  setShowErrors(false);
                  setStep(1);

                  scrollToTop();
                }}
                className="w-full py-2.5 text-xs font-bold text-[#795D44] transition-colors hover:text-alisto-primary"
              >
                Magsumite ng Isa Pang Ulat
              </button>
            </div>
          </section>
        )}

        {/* ====================================== */}
        {/* STEP 3: REDESIGNED CONFIRMATION REVIEW */}
        {/* ====================================== */}

        {!profileError && profile && step === 3 && !submissionResult && (
          <div className="space-y-4">
            {/* CONFIRMATION HEADING */}

            <header>
              <h2
                className="
                    font-display
                    text-[20px] font-extrabold
                    leading-tight tracking-tight
                    text-[#493548]
                    sm:text-[23px]
                  "
              >
                Kumpirmahin ang Iyong Ulat
              </h2>

              <p
                className="
                    mt-1.5 text-[12px]
                    leading-relaxed text-[#795D44]
                    sm:text-[13px]
                  "
              >
                Tama ba ang mga detalye?
              </p>
            </header>

            {/* SUBMISSION ERROR */}

            {submitError && (
              <div
                role="alert"
                className="
                    rounded-xl
                    border border-[#B75C48]/40
                    bg-[#FFF5F2] p-4
                    text-[12px] font-semibold
                    leading-relaxed text-[#B75C48]
                  "
              >
                {submitError}
              </div>
            )}

            {/* SEPARATE REPORT SUMMARY HEADING */}

            <div
              className="
                  relative isolate flex min-h-19
                  items-center justify-center
                  overflow-hidden rounded-xl
                  border border-[#D8BBA9]
                  bg-[#F3DFD4]
                  px-4 py-5
                  sm:min-h-21.25
                "
            >
              {/* Sunset agricultural illustration */}

              <svg
                viewBox="0 0 360 78"
                preserveAspectRatio="xMidYMid slice"
                className="
                    pointer-events-none
                    absolute inset-0
                    h-full w-full
                  "
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="report-summary-sunset"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="50%"
                  >
                    <stop offset="0%" stopColor="#F9E9DF" />

                    <stop offset="55%" stopColor="#F3DED0" />

                    <stop offset="100%" stopColor="#E9B69A" />
                  </linearGradient>
                </defs>

                {/* Sunset sky */}

                <rect
                  width="360"
                  height="78"
                  fill="url(#report-summary-sunset)"
                />

                {/* Setting sun */}

                <circle cx="309" cy="24" r="22" fill="#F9D9A6" />

                {/* Distant hills */}

                <path
                  d="M201 78Q262 8 310 53Q340 26 360 41V78Z"
                  fill="#C5A38B"
                />

                <path
                  d="M226 78Q284 40 324 57Q344 46 360 49V78Z"
                  fill="#AC9577"
                />

                {/* Agricultural fields */}

                <path d="M261 78Q307 51 360 61V78Z" fill="#88966C" />

                <path
                  d="M285 78L324 60M312 78L341 62M337 78L355 65"
                  stroke="#BAC29A"
                  strokeWidth="1.8"
                  fill="none"
                  strokeLinecap="round"
                />

                {/* Small hills on the left */}

                <path d="M0 78V56Q29 40 63 78Z" fill="#C8A58D" opacity=".65" />

                <path d="M0 78V68Q23 53 47 78Z" fill="#AD9276" opacity=".65" />

                {/* Plant stems */}

                <g
                  stroke="#8A9670"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  fill="none"
                >
                  <path d="M18 78V44M18 59L8 50M18 68L29 58" />

                  <path d="M35 78V59M35 69L44 61" />
                </g>

                {/* Plant leaves */}

                <g fill="#8A9670">
                  <ellipse
                    cx="9"
                    cy="49"
                    rx="3"
                    ry="7"
                    transform="rotate(-45 9 49)"
                  />

                  <ellipse
                    cx="28"
                    cy="57"
                    rx="3"
                    ry="7"
                    transform="rotate(45 28 57)"
                  />

                  <ellipse
                    cx="44"
                    cy="61"
                    rx="2.8"
                    ry="6"
                    transform="rotate(45 44 61)"
                  />
                </g>

                {/* Bird silhouette */}

                <path
                  d="M275 17Q279 13 283 17Q287 13 291 17"
                  stroke="#96745F"
                  strokeWidth="1.2"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>

              {/* Report summary title */}

              <h3
                id="report-summary-heading"
                className="
                    relative z-10
                    text-center
                    text-[16px] font-extrabold
                    tracking-[-0.01em]
                    text-[#795246]
                    sm:text-[18px]
                  "
              >
                Buod ng Ulat
              </h3>
            </div>

            {/* MAIN REPORT CONTAINER */}

            <section
              aria-labelledby="report-summary-heading"
              className="
                  overflow-hidden
                  rounded-2xl
                  border border-[#CDB9A6]
                  bg-white
                "
            >
              <div className="space-y-5 p-4 sm:p-5">
                {/* REPORTED PROBLEM AND EDIT BUTTON */}

                <div className="flex items-start gap-2.5">
                  {/* Colored problem illustration */}

                  <div
                    className="
                        flex h-10 w-10 shrink-0
                        items-center justify-center
                      "
                  >
                    {SelectedCategoryIcon && <SelectedCategoryIcon />}
                  </div>

                  {/* Problem information */}

                  <div className="min-w-0 flex-1">
                    <p
                      className="
                          text-[11px] font-medium
                          leading-snug
                          text-[#795D44]
                          sm:text-[12px]
                        "
                    >
                      Problema
                    </p>

                    <p
                      className="
                          mt-1 wrap-break-word
                          text-[14px] font-bold
                          leading-snug
                          text-[#493548]
                          sm:text-[15px]
                        "
                    >
                      {selectedCategory?.label ?? "Hindi pa napili"}
                    </p>
                  </div>

                  {/* Small edit details button */}

                  <button
                    type="button"
                    onClick={editReportDetails}
                    disabled={isSubmitting}
                    aria-label="Baguhin ang detalye ng ulat"
                    className="
                        group inline-flex min-h-10
                        shrink-0 cursor-pointer
                        items-center justify-center
                        rounded-md
                        transition-colors
                        focus-visible:outline-2
                        focus-visible:outline-offset-2
                        focus-visible:outline-[#925348]
                        disabled:cursor-not-allowed
                        disabled:opacity-50
                      "
                    style={{
                      fontSize: "11px",
                      lineHeight: "1",
                      padding: 0,
                      backgroundColor: "transparent",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    <span
                      className="
                          inline-flex items-center
                          justify-center gap-1
                          whitespace-nowrap
                          rounded-full
                          border border-[#DCC8BC]
                          bg-[#FFFDF9]
                          px-2.5 py-1.5
                          text-[#925348]
                          transition-colors
                          group-hover:border-[#B98576]
                          group-hover:bg-[#F8EDE5]
                        "
                      style={{
                        fontSize: "11px",
                        fontWeight: 500,
                        lineHeight: "1.2",
                      }}
                    >
                      <Pencil size={10} strokeWidth={1.8} aria-hidden="true" />
                      Baguhin
                    </span>
                  </button>
                </div>

                {/* REQUESTED ASSISTANCE */}

                <div className="flex items-center gap-2.5">
                  {/* Colored assistance illustration */}

                  <div
                    className="
                        flex h-10 w-10 shrink-0
                        items-center justify-center
                      "
                  >
                    {SelectedAssistanceIcon && <SelectedAssistanceIcon />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="
                          text-[11px] font-medium
                          leading-snug
                          text-[#795D44]
                          sm:text-[12px]
                        "
                    >
                      Kailangan
                    </p>

                    <p
                      className="
                          mt-1 wrap-break-word
                          text-[14px] font-bold
                          leading-snug
                          text-[#493548]
                          sm:text-[15px]
                        "
                    >
                      {selectedAssistance?.title ?? "Hindi pa napili"}
                    </p>
                  </div>
                </div>

                {/* CROPS AND LOCATION */}

                <div
                  className="
                      grid grid-cols-2
                      items-start gap-4 pt-1
                      sm:gap-6
                    "
                >
                  {/* Affected crops */}

                  <div className="min-w-0">
                    <p
                      className="
                          mb-2 text-[11px]
                          font-medium
                          text-[#795D44]
                          sm:text-[12px]
                        "
                    >
                      Mga Pananim
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {form.selectedCrops.map((crop) => (
                        <span
                          key={crop}
                          className="
                              max-w-full wrap-break-word
                              rounded-full
                              border border-[#CCD8BC]
                              bg-[#E9EFDF]
                              px-2.5 py-1
                              text-[11px] font-semibold
                              capitalize
                              text-[#4F6538]
                              sm:text-[12px]
                            "
                        >
                          {crop}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Farm location */}

                  <div className="min-w-0">
                    <p
                      className="
                          mb-2 text-[11px]
                          font-medium
                          text-[#795D44]
                          sm:text-[12px]
                        "
                    >
                      Lokasyon
                    </p>

                    <div className="flex items-center gap-1.5">
                      <FarmLocationIcon />

                      <p
                        className="
                            min-w-0 wrap-break-word
                            text-[13px] font-bold
                            leading-snug
                            text-[#493548]
                            sm:text-[14px]
                          "
                      >
                        {profile.barangay ?? "Walang lokasyon"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* REPORT DESCRIPTION */}

                <div>
                  <p
                    className="
                        mb-2 text-[12px]
                        font-semibold
                        text-[#795D44]
                        sm:text-[13px]
                      "
                  >
                    Detalye
                  </p>

                  {/* Outlined description box */}

                  <div
                    className="
                        min-h-19.5
                        rounded-[10px]
                        border-[1.5px]
                        border-[#C5AE96]
                        bg-[#FCF9F4]
                        px-3.5 py-3
                        sm:px-4
                      "
                  >
                    <p
                      className="
                          whitespace-pre-wrap
                          wrap-break-word
                          text-[13px]
                          leading-[1.7]
                          text-[#493548]
                          sm:text-[14px]
                        "
                    >
                      {form.description || "Walang inilagay na detalye."}
                    </p>
                  </div>
                </div>

                {/* ATTACHED PHOTOS */}

                <div className="space-y-3 pt-1">
                  {/* Photos heading and edit button */}

                  <div className="flex items-center justify-between gap-2">
                    <h4
                      className="
                          text-[13px] font-bold
                          text-[#493548]
                          sm:text-[14px]
                        "
                    >
                      Mga Larawan
                    </h4>

                    {/* Small edit photos button */}

                    <button
                      type="button"
                      onClick={editReportPhotos}
                      disabled={isSubmitting}
                      aria-label="Baguhin ang mga inilakip na larawan"
                      className="
                          group inline-flex min-h-10
                          shrink-0 cursor-pointer
                          items-center justify-center
                          rounded-md
                          transition-colors
                          focus-visible:outline-2
                          focus-visible:outline-offset-2
                          focus-visible:outline-[#925348]
                          disabled:cursor-not-allowed
                          disabled:opacity-50
                        "
                      style={{
                        fontSize: "11px",
                        lineHeight: "1",
                        padding: 0,
                        backgroundColor: "transparent",
                        border: "none",
                        boxShadow: "none",
                      }}
                    >
                      <span
                        className="
                            inline-flex items-center
                            justify-center gap-1
                            whitespace-nowrap
                            rounded-full
                            border border-[#DCC8BC]
                            bg-[#FFFDF9]
                            px-2.5 py-1.5
                            text-[#925348]
                            transition-colors
                            group-hover:border-[#B98576]
                            group-hover:bg-[#F8EDE5]
                          "
                        style={{
                          fontSize: "11px",
                          fontWeight: 500,
                          lineHeight: "1.2",
                        }}
                      >
                        <Pencil
                          size={10}
                          strokeWidth={1.8}
                          aria-hidden="true"
                        />
                        Baguhin
                      </span>
                    </button>
                  </div>

                  {/* Actual attached photos */}

                  {photos.length > 0 ? (
                    <>
                      <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                        {photos.map((photo, index) => (
                          <ReviewPhoto
                            key={`${photo.name}-${index}`}
                            photo={photo}
                            index={index}
                          />
                        ))}
                      </div>

                      <p
                        className="
                            text-[11px]
                            leading-relaxed
                            text-[#795D44]
                          "
                      >
                        {photos.length} larawan ang inilakip
                      </p>
                    </>
                  ) : (
                    <div
                      className="
                          flex min-h-10
                          items-center gap-2.5
                        "
                    >
                      <ReviewPhotoIcon />

                      <p
                        className="
                            text-[12px]
                            leading-relaxed
                            text-[#795D44]
                            sm:text-[13px]
                          "
                      >
                        Walang inilakip na larawan.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* SIGNATURE SUNSET ACCENT */}

              <div aria-hidden="true" className="flex h-1 w-full">
                <span className="flex-1 bg-[#D9AD91]" />

                <span className="flex-1 bg-[#B97562]" />

                <span className="flex-1 bg-[#796078]" />
              </div>
            </section>

            {/* SUBMIT REPORT BUTTON */}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSubmitReport}
              className="
                  group relative flex
                  min-h-14 w-full
                  cursor-pointer items-center
                  justify-center overflow-hidden
                  rounded-[14px]
                  border border-[#587717]
                  bg-[#65851D]
                  px-5 py-3 text-white
                  shadow-[0_5px_14px_rgba(69,95,20,0.17)]
                  transition-all duration-200
                  hover:-translate-y-0.5
                  hover:bg-[#587717]
                  active:scale-[0.99]
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                  disabled:hover:translate-y-0
                "
            >
              <span
                className="
                    relative flex w-full
                    items-center justify-center
                    gap-3
                  "
              >
                <span
                  className="
                      text-center text-[13px]
                      font-bold sm:text-sm
                    "
                >
                  {isSubmitting ? "Ipinapasa ang Ulat..." : "Isumite ang Ulat"}
                </span>

                <span
                  className="
                      flex h-8 w-8 shrink-0
                      items-center justify-center
                      rounded-full
                      border border-white/25
                      bg-white/15
                    "
                >
                  {isSubmitting ? (
                    <RefreshCw size={17} className="animate-spin" />
                  ) : (
                    <Check size={19} strokeWidth={2.5} />
                  )}
                </span>
              </span>
            </button>

            {/* BACK BUTTON */}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={goBack}
              className="
                  flex min-h-10 w-full
                  cursor-pointer items-center
                  justify-center gap-2
                  rounded-lg py-2
                  text-[12px] font-semibold
                  text-[#795D44]
                  transition-colors
                  hover:text-[#493548]
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
            >
              <ArrowLeft size={16} strokeWidth={2} />
              Bumalik sa Larawan
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
