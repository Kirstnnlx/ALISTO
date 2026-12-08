import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import {
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  LogOut,
  Pencil,
  RefreshCw,
  Search,
  X,
} from "lucide-react";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import FarmerFarmMap from "../../components/farmer/FarmerFarmMap";
import ProfileIllustration from "../../components/farmer/ProfileIllustration";
import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";
import FarmLocationPicker, {
  type Coords,
} from "../../components/onboarding/FarmLocationPicker";
import { CROPS } from "../../data/crops";
import { BARANGAYS, resolveBarangayCoords } from "../../data/barangays";

import { updateFarmerProfile } from "../../lib/services/profile";
import { supabase } from "../../lib/supabase";

type FarmerProfile = {
  fullName: string;
  email: string;
  mobileNumber: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  crops: string[];
};

type IllustrationName =
  | "identity"
  | "email"
  | "phone"
  | "location"
  | "crops"
  | "security";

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

function getCropDisplayLabel(cropValueOrLabel: string): string {
  const matched = CROPS.find(
    (c) =>
      c.value.toLowerCase() === cropValueOrLabel.toLowerCase() ||
      c.label.toLowerCase() === cropValueOrLabel.toLowerCase(),
  );
  return matched ? matched.label : cropValueOrLabel;
}

function getShortCropLabel(cropValueOrLabel: string): string {
  return getCropDisplayLabel(cropValueOrLabel).split(" (")[0];
}

function getBarangayDisplayLabel(value: string): string {
  if (!value) return "";
  const matched = BARANGAYS.find(
    (b) => b.value.toLowerCase() === value.trim().toLowerCase(),
  );
  return matched ? matched.label : value;
}

function SearchableBarangayDropdown({
  id,
  value,
  onChange,
  hasError = false,
}: {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
  hasError?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  function closeDropdown() {
    setOpen(false);
    setQuery("");
  }

  useEffect(() => {
    if (!open) return;

    function handleOutsideClick(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
        setQuery("");
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frameId = requestAnimationFrame(() => searchInputRef.current?.focus());
    return () => cancelAnimationFrame(frameId);
  }, [open]);

  const filteredBarangays = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return BARANGAYS;
    return BARANGAYS.filter(
      (b) =>
        b.label.toLowerCase().includes(trimmed) ||
        b.value.toLowerCase().includes(trimmed),
    );
  }, [query]);

  const selectedLabel = getBarangayDisplayLabel(value);

  return (
    <div ref={containerRef} className="relative w-full min-w-0">
      <button
        id={id}
        type="button"
        aria-expanded={open}
        aria-haspopup="listbox"
        onClick={() => {
          if (open) {
            closeDropdown();
          } else {
            setOpen(true);
          }
        }}
        className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-[10px] border bg-[#FFFDF8] px-3 py-2.5 text-left text-base font-medium transition focus:outline-none sm:text-[13px] ${
          hasError
            ? "border-[#A44B40] text-[#493548]"
            : open
              ? "border-[#65851D] text-[#493548]"
              : "border-[#CBB8A6] text-[#493548] hover:border-[#A8927E]"
        }`}
      >
        <span
          className={`min-w-0 truncate ${
            selectedLabel ? "text-[#493548]" : "text-[#92735F]"
          }`}
        >
          {selectedLabel || "Pumili ng barangay..."}
        </span>

        <ChevronDown
          size={16}
          className={`shrink-0 text-[#795D44] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Listahan ng Barangay"
          className="
            absolute left-0 right-0 z-50 mt-1.5
            overflow-hidden rounded-xl
            border border-[#CBB8A6]
            bg-white
            shadow-[0_12px_28px_rgba(73,53,72,0.16)]
          "
        >
          <div className="border-b border-[#EFE6DC] bg-[#FFFDF8] p-2">
            <div className="relative flex items-center">
              <Search
                size={14}
                className="pointer-events-none absolute left-2.5 text-[#92735F]"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Maghanap ng barangay..."
                className="w-full rounded-lg border border-[#D8C8B8] bg-white py-1.5 pl-8 pr-7 text-base text-[#493548] placeholder:text-[#A58975] focus:border-[#65851D] focus:outline-none sm:text-[12px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Burahin ang paghahanap"
                  className="absolute right-2 cursor-pointer text-[#92735F] hover:text-[#493548]"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="max-h-52 overflow-y-auto overscroll-contain p-1">
            {filteredBarangays.length > 0 ? (
              filteredBarangays.map((item) => {
                const isSelected =
                  value.trim().toLowerCase() === item.value.toLowerCase();
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(item.value);
                      closeDropdown();
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-[13px] transition ${
                      isSelected
                        ? "bg-[#EFF5E4] font-semibold text-[#4E6B12]"
                        : "font-medium text-[#493548] hover:bg-[#FAF5EE]"
                    }`}
                  >
                    <span className="min-w-0 truncate">{item.label}</span>
                    {isSelected && (
                      <Check size={14} className="shrink-0 text-[#65851D]" />
                    )}
                  </button>
                );
              })
            ) : (
              <p className="px-3 py-4 text-center text-[12px] text-[#92735F]">
                Walang nahanap na barangay.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
function ProfileHeader() {
  return (
    <section
      className="
        overflow-hidden
        rounded-2xl
        border border-[#BA9E8C]
        bg-white
        shadow-[0_4px_14px_rgba(100,73,51,0.08)]
      "
    >
      <div
        className="
          relative isolate flex
          min-h-28 items-center
          overflow-hidden
          px-4 py-5
          sm:min-h-36.25 sm:px-7 sm:py-6
        "
        style={{
          background:
            "linear-gradient(115deg, #FBEDE3 0%, #F3DED0 53%, #E9B69D 100%)",
        }}
      >
        <svg
          viewBox="0 0 190 150"
          preserveAspectRatio="xMaxYMax meet"
          aria-hidden="true"
          className="
            pointer-events-none
            absolute bottom-0 right-0
            -z-10 h-full w-[44%] sm:w-[46%]
          "
        >
          <circle cx="143" cy="35" r="29" fill="#FBE2B4" />
          <path d="M0 150Q48 67 95 112Q144 56 190 88V150Z" fill="#C8AA93" />
          <path d="M18 150Q80 98 128 125Q164 95 190 107V150Z" fill="#A0A487" />
          <path d="M36 150Q120 117 190 130V150Z" fill="#82906B" />
          <path
            d="M91 150L128 125M119 150L148 128M148 150L169 130"
            stroke="#C4CCA7"
            strokeWidth="1.8"
          />
          <g transform="translate(55 27) rotate(9 45 50)">
            <rect
              x="-7"
              y="10"
              width="83"
              height="102"
              rx="8"
              fill="#BF8E73"
              opacity=".55"
              transform="rotate(-17 35 50)"
            />
            <rect
              width="86"
              height="108"
              rx="9"
              fill="#B28B70"
              stroke="#987158"
              strokeWidth="1.5"
            />
            <rect x="6" y="6" width="74" height="96" rx="5" fill="#FFF9EB" />
            <rect x="15" y="17" width="56" height="48" rx="5" fill="#BDDCE5" />
            <path d="M23 65V57Q23 46 43 46Q63 46 63 57V65Z" fill="#498736" />
            <ellipse cx="43" cy="35" rx="12" ry="14" fill="#DCA66D" />
            <path
              d="M31 35Q26 15 43 18Q60 19 55 35L46 26L31 32Z"
              fill="#493023"
            />
            <circle cx="39" cy="35" r="1.4" fill="#493023" />
            <circle cx="47" cy="35" r="1.4" fill="#493023" />
            <path
              d="M39 41Q43 44 47 41"
              stroke="#985A37"
              strokeWidth="1.3"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M16 77H70M16 85H62M16 93H50"
              stroke="#C7B29F"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <rect x="27" y="-7" width="32" height="17" rx="5" fill="#45634F" />
            <rect x="36" y="-3" width="14" height="4" rx="2" fill="#DCE1CE" />
          </g>
          <path
            d="M174 150V109M174 126L164 117M174 137L184 128"
            stroke="#557B43"
            strokeWidth="2"
            fill="none"
          />
          <ellipse
            cx="164"
            cy="117"
            rx="3.5"
            ry="7"
            fill="#6D9B4F"
            transform="rotate(-40 164 117)"
          />
          <ellipse
            cx="184"
            cy="128"
            rx="3.5"
            ry="7"
            fill="#6D9B4F"
            transform="rotate(40 184 128)"
          />
        </svg>

        <div className="min-w-0 max-w-[60%] sm:max-w-[63%]">
          <h1
            className="
              font-display
              text-[22px] font-extrabold
              leading-tight text-[#493548]
              sm:text-[30px]
            "
          >
            Aking Profile
          </h1>

          <p
            className="
              mt-1.5 text-[11px]
              leading-relaxed text-[#795D44]
              sm:mt-2 sm:text-[13px]
            "
          >
            Ang iyong impormasyon at sakahan.
          </p>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({
  title,
  editable = false,
  isEditing = false,
  onToggleEdit,
}: {
  title: string;
  editable?: boolean;
  isEditing?: boolean;
  onToggleEdit?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <h2
        className="
          min-w-0 text-[14px] font-extrabold
          text-[#493548]
          sm:text-[16px]
        "
      >
        {title}
      </h2>

      {editable && !isEditing && onToggleEdit && (
        <button
          type="button"
          onClick={onToggleEdit}
          className="
            flex shrink-0 cursor-pointer
            items-center justify-center gap-1.5
            rounded-full
            text-[#795D44]
            transition-colors hover:bg-[#F8EFE6]
          "
          style={{
            padding: "6px 11px",
            border: "1px solid #BE9C87",
            backgroundColor: "#FFFDF8",
            boxShadow: "none",
          }}
        >
          <Pencil size={12} strokeWidth={1.8} />
          <span
            style={{
              fontSize: "11px",
              fontWeight: 600,
              lineHeight: "15px",
            }}
          >
            Baguhin
          </span>
        </button>
      )}
    </div>
  );
}

function ProfileInfoRow({
  illustration,
  label,
  value,
}: {
  illustration: IllustrationName;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 py-3 sm:gap-3.5 sm:py-3.5">
      <ProfileIllustration
        name={illustration}
        className="h-11 w-11 shrink-0 sm:h-13.5 sm:w-13.5"
      />

      <div className="min-w-0 flex-1">
        <p
          className="
            text-[11px] font-medium
            text-[#92735F]
            sm:text-[12px]
          "
        >
          {label}
        </p>

        <p
          className="
            mt-0.5 wrap-break-word
            text-[13px] font-semibold
            leading-snug text-[#493548]
            sm:mt-1 sm:text-[14px]
          "
        >
          {value || "Walang nakasaad"}
        </p>
      </div>
    </div>
  );
}

function PersonalInformationCard({
  profile,
  onSaved,
}: {
  profile: FarmerProfile;
  onSaved: (updated: FarmerProfile) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [mobileNumber, setMobileNumber] = useState(profile.mobileNumber);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    fullName?: string;
    mobile?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);

  function startEditing() {
    setFullName(profile.fullName);
    setMobileNumber(profile.mobileNumber);
    setFieldErrors({});
    setFormError(null);
    setEditing(true);
  }

  function handleCancel() {
    setFullName(profile.fullName);
    setMobileNumber(profile.mobileNumber);
    setFieldErrors({});
    setFormError(null);
    setEditing(false);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    const errors: typeof fieldErrors = {};
    const cleanedName = fullName.trim().replace(/\s+/g, " ");
    const digits = mobileNumber.replace(/\D/g, "");
    const normalizedMobile =
      digits.startsWith("63") && digits.length === 12
        ? "0" + digits.slice(2)
        : digits;

    if (!cleanedName || cleanedName.length < 2) {
      errors.fullName = "Ilagay ang iyong buong pangalan.";
    }

    if (!normalizedMobile) {
      errors.mobile = "Ilagay ang iyong numero ng cellphone.";
    } else if (!/^09\d{9}$/.test(normalizedMobile)) {
      errors.mobile = "Gamitin ang tamang format: 09XX XXX XXXX.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setFormError(null);
    setSaving(true);

    const { error: saveError } = await updateFarmerProfile({
      fullName: cleanedName,
      mobileNumber: normalizedMobile,
      barangay: profile.barangay,
      latitude: profile.latitude,
      longitude: profile.longitude,
      crops: profile.crops,
    });

    setSaving(false);

    if (saveError) {
      setFormError(saveError);
      return;
    }

    onSaved({
      ...profile,
      fullName: cleanedName,
      mobileNumber: normalizedMobile,
    });
    setEditing(false);
  }

  return (
    <section className="space-y-2.5 sm:space-y-3">
      <SectionHeading
        title="Personal na Impormasyon"
        editable
        isEditing={editing}
        onToggleEdit={startEditing}
      />

      <div
        className="
          min-w-0 rounded-[14px]
          border-[1.5px] border-[#BA9E8C]
          bg-white px-3.5 py-1
          shadow-[0_3px_10px_rgba(100,73,51,0.05)]
          sm:px-5
        "
      >
        {!editing ? (
          <div className="divide-y divide-[#EBE1D6]">
            <ProfileInfoRow
              illustration="identity"
              label="Buong Pangalan"
              value={profile.fullName}
            />
            <ProfileInfoRow
              illustration="email"
              label="Email"
              value={profile.email}
            />
            <ProfileInfoRow
              illustration="phone"
              label="Numero ng Telepono"
              value={profile.mobileNumber}
            />
          </div>
        ) : (
          <form onSubmit={handleSave} noValidate className="space-y-3.5 py-3.5">
            <div>
              <label
                htmlFor="farmer-full-name"
                className="block text-[11px] font-semibold text-[#795D44]"
              >
                Buong Pangalan <span className="text-[#A44B40]">*</span>
              </label>
              <input
                id="farmer-full-name"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.fullName)}
                className="mt-1 w-full rounded-[10px] border border-[#CBB8A6] bg-[#FFFDF8] px-3 py-2 text-base font-medium text-[#493548] focus:border-[#65851D] focus:outline-none sm:text-[13px]"
              />
              {fieldErrors.fullName && (
                <p
                  role="alert"
                  className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#A44B40]"
                >
                  <CircleAlert size={13} className="shrink-0" />
                  <span>{fieldErrors.fullName}</span>
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="farmer-mobile-number"
                className="block text-[11px] font-semibold text-[#795D44]"
              >
                Numero ng cellphone <span className="text-[#A44B40]">*</span>
              </label>
              <input
                id="farmer-mobile-number"
                type="tel"
                inputMode="numeric"
                autoComplete="tel"
                placeholder="09XX XXX XXXX"
                value={mobileNumber}
                onChange={(e) => {
                  setMobileNumber(e.target.value);
                  setFieldErrors((prev) => ({ ...prev, mobile: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.mobile)}
                className="mt-1 w-full rounded-[10px] border border-[#CBB8A6] bg-[#FFFDF8] px-3 py-2 text-base font-medium text-[#493548] focus:border-[#65851D] focus:outline-none sm:text-[13px]"
              />
              {fieldErrors.mobile && (
                <p
                  role="alert"
                  className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#A44B40]"
                >
                  <CircleAlert size={13} className="shrink-0" />
                  <span>{fieldErrors.mobile}</span>
                </p>
              )}
            </div>

            <div className="rounded-[10px] bg-[#FAF6F0] px-3 py-2">
              <p className="text-[11px] font-medium text-[#92735F]">Email</p>
              <p className="break-all text-[12px] font-semibold text-[#6E5641]">
                {profile.email || "Walang nakasaad"}
              </p>
            </div>

            {formError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[12px] font-medium text-[#A44B40]"
              >
                <CircleAlert size={14} className="shrink-0" />
                <span>{formError}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleCancel}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#CBB8A6] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#6E5641] hover:bg-[#FAF6F0]"
              >
                <X size={13} />
                Kanselahin
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#65851D] px-4 py-1.5 text-[12px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                <Check size={13} />
                {saving ? "Sine-save..." : "I-save"}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function FarmInformationCard({
  profile,
  onSaved,
}: {
  profile: FarmerProfile;
  onSaved: (updated: FarmerProfile) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [barangay, setBarangay] = useState(profile.barangay);
  const [coords, setCoords] = useState<Coords>(
    profile.latitude !== null && profile.longitude !== null
      ? { latitude: profile.latitude, longitude: profile.longitude }
      : null,
  );
  const [selectedCrops, setSelectedCrops] = useState<string[]>(profile.crops);
  const [cropSearch, setCropSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    barangay?: string;
    coords?: string;
    crops?: string;
  }>({});
  const [formError, setFormError] = useState<string | null>(null);

  const popularCrops = useMemo(
    () =>
      POPULAR_CROP_VALUES.map((value) =>
        CROPS.find((crop) => crop.value === value),
      ).filter((crop) => crop !== undefined),
    [],
  );

  const filteredCrops = useMemo(() => {
    const query = cropSearch.trim().toLowerCase();
    if (!query) return [];
    return CROPS.filter(
      (crop) =>
        crop.label.toLowerCase().includes(query) ||
        crop.value.toLowerCase().includes(query),
    );
  }, [cropSearch]);

  function startEditing() {
    setBarangay(profile.barangay);
    setCoords(
      profile.latitude !== null && profile.longitude !== null
        ? { latitude: profile.latitude, longitude: profile.longitude }
        : null,
    );
    setSelectedCrops(profile.crops);
    setCropSearch("");
    setFieldErrors({});
    setFormError(null);
    setEditing(true);
  }

  function handleCancel() {
    setBarangay(profile.barangay);
    setCoords(
      profile.latitude !== null && profile.longitude !== null
        ? { latitude: profile.latitude, longitude: profile.longitude }
        : null,
    );
    setSelectedCrops(profile.crops);
    setCropSearch("");
    setFieldErrors({});
    setFormError(null);
    setEditing(false);
  }

  function handleBarangayChange(nextBarangay: string) {
    setBarangay(nextBarangay);
    setFieldErrors((prev) => ({ ...prev, barangay: undefined }));

    if (!coords) {
      const [lat, lng] = resolveBarangayCoords(nextBarangay);
      setCoords({ latitude: lat, longitude: lng });
    }
  }

  function toggleCrop(value: string) {
    setSelectedCrops((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );
    setFieldErrors((prev) => ({ ...prev, crops: undefined }));
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    const errors: typeof fieldErrors = {};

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
    setFormError(null);
    setSaving(true);

    const { error: saveError } = await updateFarmerProfile({
      fullName: profile.fullName,
      mobileNumber: profile.mobileNumber,
      barangay,
      latitude: coords!.latitude,
      longitude: coords!.longitude,
      crops: selectedCrops,
    });

    setSaving(false);

    if (saveError) {
      setFormError(saveError);
      return;
    }

    onSaved({
      ...profile,
      barangay,
      latitude: coords!.latitude,
      longitude: coords!.longitude,
      crops: selectedCrops,
    });
    setEditing(false);
  }

  const hasFarmLocation =
    profile.latitude !== null &&
    profile.longitude !== null &&
    Number.isFinite(profile.latitude) &&
    Number.isFinite(profile.longitude) &&
    Math.abs(profile.latitude) <= 90 &&
    Math.abs(profile.longitude) <= 180;

  return (
    <section className="space-y-2.5 sm:space-y-3">
      <SectionHeading
        title="Aking Sakahan"
        editable
        isEditing={editing}
        onToggleEdit={startEditing}
      />

      <div
        className="
          min-w-0 rounded-[14px]
          border-[1.5px] border-[#A3AE8D]
          bg-white p-3.5
          shadow-[0_3px_10px_rgba(100,73,51,0.05)]
          sm:p-5
        "
      >
        {!editing ? (
          <>
            <div className="flex items-center gap-3 sm:gap-3.5">
              <ProfileIllustration
                name="location"
                className="h-11 w-11 shrink-0 sm:h-14 sm:w-14"
              />

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-[#92735F] sm:text-[12px]">
                  Lokasyon ng Sakahan
                </p>

                <p className="mt-0.5 wrap-break-word text-[14px] font-bold text-[#493548] sm:mt-1 sm:text-[15px]">
                  {getBarangayDisplayLabel(profile.barangay) || "Walang nakasaad"}
                </p>
              </div>
            </div>

            <div className="relative isolate mt-3.5 overflow-hidden rounded-[10px] border border-[#BCC6AE] bg-[#F2F5EB] sm:mt-4">
              {hasFarmLocation ? (
                <FarmerFarmMap
                  barangay={profile.barangay}
                  latitude={profile.latitude}
                  longitude={profile.longitude}
                />
              ) : (
                <div className="flex min-h-40 flex-col items-center justify-center gap-2 px-4 py-5 text-center sm:min-h-42.5 sm:px-5 sm:py-6">
                  <ProfileIllustration name="location" className="h-14 w-14" />

                  <p className="text-[13px] font-semibold text-[#657D46]">
                    Wala pang nakatalang lokasyon
                  </p>

                  <p className="text-[11px] leading-relaxed text-[#92735F]">
                    Dito makikita ang lokasyon ng iyong sakahan.
                  </p>
                </div>
              )}
            </div>

            <div className="my-4 h-px bg-[#E3E7DC] sm:my-5" />

            <div className="flex items-center gap-3 sm:gap-3.5">
              <ProfileIllustration
                name="crops"
                className="h-11 w-11 shrink-0 sm:h-14 sm:w-14"
              />

              <div className="min-w-0 flex-1">
                <h3 className="text-[14px] font-bold text-[#493548] sm:text-[15px]">
                  Mga Pananim
                </h3>

                <p className="mt-0.5 text-[11px] text-[#92735F] sm:mt-1 sm:text-[12px]">
                  {profile.crops.length} nakarehistrong pananim
                </p>
              </div>
            </div>

            {profile.crops.length > 0 ? (
              <div className="mt-3.5 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
                {profile.crops.map((crop) => (
                  <span
                    key={crop}
                    className="
                      rounded-full
                      border border-[#A9B394]
                      bg-[#F5F7EF]
                      px-3 py-1
                      text-[11.5px] font-medium
                      text-[#657D46]
                      sm:px-3.5 sm:py-1.5 sm:text-[12px]
                    "
                  >
                    {getShortCropLabel(crop)}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3.5 text-[12px] text-[#92735F] sm:mt-4">
                Wala pang nakarehistrong pananim.
              </p>
            )}
          </>
        ) : (
          <form onSubmit={handleSave} noValidate className="min-w-0 space-y-4 sm:space-y-5">
            <div className="relative z-20 min-w-0">
              <label
                htmlFor="farmer-barangay"
                className="block text-[11px] font-semibold text-[#795D44]"
              >
                Barangay <span className="text-[#A44B40]">*</span>
              </label>
              <div className="mt-1 min-w-0">
                <SearchableBarangayDropdown
                  id="farmer-barangay"
                  value={barangay}
                  onChange={handleBarangayChange}
                  hasError={Boolean(fieldErrors.barangay)}
                />
              </div>
              {fieldErrors.barangay && (
                <p
                  role="alert"
                  className="mt-1 flex items-center gap-1 text-[11px] font-medium text-[#A44B40]"
                >
                  <CircleAlert size={13} className="shrink-0" />
                  <span>{fieldErrors.barangay}</span>
                </p>
              )}
            </div>

            <div className="relative z-10 min-w-0">
              <label className="block text-[11px] font-semibold text-[#795D44]">
                Lokasyon ng iyong sakahan{" "}
                <span className="text-[#A44B40]">*</span>
              </label>
              <div className="mt-1.5 min-w-0">
                <FarmLocationPicker
                  value={coords}
                  onChange={(value) => {
                    setCoords(value);
                    setFieldErrors((prev) => ({ ...prev, coords: undefined }));
                  }}
                  error={fieldErrors.coords}
                />
              </div>
            </div>

            <div className="min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="block text-[11px] font-semibold text-[#795D44]">
                  Mga pananim na itinatanim{" "}
                  <span className="text-[#A44B40]">*</span>
                </label>
                <span className="shrink-0 text-[11px] font-semibold text-[#92735F]">
                  {selectedCrops.length} napili
                </span>
              </div>

              {selectedCrops.length > 0 && (
                <div className="mb-3">
                  <p className="mb-1.5 text-[11px] font-semibold text-[#795D44]">
                    Mga napili mo
                  </p>
                  <div className="flex flex-wrap gap-1.5 sm:gap-2">
                    {selectedCrops.map((value) => (
                      <span
                        key={value}
                        className="inline-flex max-w-full items-center gap-1 rounded-full bg-alisto-primary px-2.5 py-1 text-[11px] font-semibold text-white sm:px-3 sm:py-1.5"
                      >
                        <span className="truncate">{getCropDisplayLabel(value)}</span>
                        <button
                          type="button"
                          onClick={() => toggleCrop(value)}
                          aria-label={`Alisin ang ${getCropDisplayLabel(value)}`}
                          className="shrink-0 rounded-full hover:bg-white/20"
                        >
                          <X size={13} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <p className="mb-1.5 text-[11px] font-semibold text-[#795D44]">
                Mga karaniwang pananim
              </p>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                {popularCrops.map((crop) => {
                  const isSelected = selectedCrops.includes(crop.value);
                  return (
                    <button
                      key={crop.value}
                      type="button"
                      onClick={() => toggleCrop(crop.value)}
                      aria-pressed={isSelected}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11.5px] font-medium transition sm:px-3 sm:text-[12px] ${
                        isSelected
                          ? "border-alisto-leaf bg-alisto-leaf text-white"
                          : "border-[#D6C8B9] bg-white text-[#493548] hover:bg-[#FAF7F1]"
                      }`}
                    >
                      {isSelected && <Check size={13} />}
                      {crop.label.split(" (")[0]}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3">
                <label
                  htmlFor="profile-crop-search"
                  className="mb-1.5 block text-[11px] font-semibold text-[#795D44]"
                >
                  Iba pang pananim
                </label>
                <div className="relative">
                  <Search
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#92735F]"
                  />
                  <input
                    id="profile-crop-search"
                    type="text"
                    value={cropSearch}
                    onChange={(e) => setCropSearch(e.target.value)}
                    placeholder="Hanapin ang iyong pananim..."
                    className="w-full rounded-[10px] border border-[#CBB8A6] bg-[#FFFDF8] py-2 pl-9 pr-3 text-base font-medium text-[#493548] focus:border-[#65851D] focus:outline-none sm:text-[12px]"
                  />
                </div>

                {cropSearch.trim() && (
                  <div className="mt-2 max-h-36 overflow-y-auto rounded-xl border border-[#E5DCD0] bg-[#FAF7F1] p-2">
                    {filteredCrops.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {filteredCrops.map((crop) => {
                          const isSelected = selectedCrops.includes(crop.value);
                          return (
                            <button
                              key={crop.value}
                              type="button"
                              onClick={() => toggleCrop(crop.value)}
                              aria-pressed={isSelected}
                              className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-medium ${
                                isSelected
                                  ? "bg-alisto-leaf text-white"
                                  : "bg-white text-[#493548] hover:bg-[#F0E9DE]"
                              }`}
                            >
                              {isSelected && "✓ "}
                              {crop.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="p-2 text-center text-[11px] text-[#92735F]">
                        Walang nahanap na pananim.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {fieldErrors.crops && (
                <p
                  role="alert"
                  className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#A44B40]"
                >
                  <CircleAlert size={13} className="shrink-0" />
                  <span>{fieldErrors.crops}</span>
                </p>
              )}
            </div>

            {formError && (
              <p
                role="alert"
                className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[12px] font-medium text-[#A44B40]"
              >
                <CircleAlert size={14} className="shrink-0" />
                <span>{formError}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={saving}
                onClick={handleCancel}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#CBB8A6] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[#6E5641] hover:bg-[#FAF6F0]"
              >
                <X size={13} />
                Kanselahin
              </button>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#65851D] px-4 py-1.5 text-[12px] font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                <Check size={13} />
                {saving ? "Sine-save..." : "I-save"}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

function AccountSecurityCard({
  onChangePassword,
}: {
  onChangePassword: () => void;
}) {
  return (
    <section className="space-y-2.5 sm:space-y-3">
      <SectionHeading title="Seguridad ng Account" />

      <button
        type="button"
        onClick={onChangePassword}
        className="
          flex w-full cursor-pointer items-center
          gap-3 rounded-[14px]
          text-left transition-colors hover:bg-[#FAF6F0] sm:gap-3.5
        "
        style={{
          padding: "14px",
          border: "1.5px solid #B8A6B5",
          backgroundColor: "#FFFFFF",
          boxShadow: "0 3px 10px rgba(100,73,51,0.05)",
        }}
      >
        <ProfileIllustration
          name="security"
          className="h-11 w-11 shrink-0 sm:h-12.5 sm:w-12.5"
        />

        <span className="block min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-[#493548] sm:text-[14px]">
            Baguhin ang Password
          </span>

          <span className="mt-1 block text-[11px] font-normal leading-relaxed text-[#92735F]">
            Magpadala ng link sa iyong email para magpalit ng password.
          </span>
        </span>

        <ChevronRight size={18} className="shrink-0 text-[#795D44]" />
      </button>
    </section>
  );
}

export default function FarmerProfilePage() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setError(null);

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

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select(
            "full_name, mobile_number, barangay, latitude, longitude, crops",
          )
          .eq("id", user.id)
          .single();

        if (profileError || !data) {
          throw new Error("Hindi makuha ang iyong impormasyon. Subukan muli.");
        }

        const registeredCrops: string[] = Array.isArray(data.crops)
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
          fullName: data.full_name ?? "",
          email: user.email ?? "",
          mobileNumber: data.mobile_number ?? "",
          barangay: data.barangay ?? "",
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          crops: registeredCrops,
        };

        if (!cancelled) {
          setProfile(farmerProfile);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "May problema sa pagkuha ng iyong profile.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  async function handleLogout() {
    if (signingOut) return;

    setSigningOut(true);
    setLogoutError(null);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Hindi makapag-logout. Subukan muli.");
    } finally {
      setSigningOut(false);
    }
  }

  if (loading) {
    return (
      <AlistoLoadingScreen message="Kinukuha ang iyong personal na impormasyon..." />
    );
  }

  return (
    <div
      className="
        relative isolate
        min-h-screen overflow-x-clip
        bg-[#FFFDF8] text-alisto-primary
      "
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute inset-0 -z-10
        "
        style={{
          background: `
            radial-gradient(
              ellipse 85% 650px at 0% 0%,
              rgba(255, 209, 139, 0.65),
              rgba(255, 234, 210, 0.3) 55%,
              transparent 80%
            ),
            radial-gradient(
              ellipse 95% 80% at 100% 100%,
              rgba(224, 161, 138, 0.25),
              transparent 70%
            )
          `,
        }}
      />

      <div className="relative z-20">
        <FarmerNavigation />
      </div>

      <main
        className="
          mx-auto w-full max-w-140 min-w-0
          px-3.5 pb-28 pt-6
          sm:px-6 sm:pb-32 sm:pt-10
          lg:pb-16
        "
      >
        {!loading && error && (
          <div
            className="
              rounded-[14px]
              border border-[#D2AAA0]
              bg-white p-5 text-center sm:p-6
            "
          >
            <ProfileIllustration
              name="identity"
              className="mx-auto h-16 w-16"
            />

            <h2 className="mt-3 text-[16px] font-bold text-[#493548]">
              Hindi makuha ang profile
            </h2>

            <p
              role="alert"
              className="mt-2 text-[12px] leading-relaxed text-[#92735F]"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              className="
                mt-4 inline-flex items-center
                justify-center gap-2
                rounded-full text-white
              "
              style={{
                backgroundColor: "#65851D",
                border: "1px solid #587717",
                padding: "10px 18px",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} />
              Subukan Muli
            </button>
          </div>
        )}

        {!loading && !error && profile && (
          <div className="min-w-0 space-y-5 sm:space-y-6">
            <ProfileHeader />

            <PersonalInformationCard
              profile={profile}
              onSaved={(updated) => setProfile(updated)}
            />

            <FarmInformationCard
              profile={profile}
              onSaved={(updated) => setProfile(updated)}
            />

            <AccountSecurityCard
              onChangePassword={() => navigate("/forgot-password")}
            />

            <div>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="
                  flex min-h-11.5 w-full
                  cursor-pointer items-center
                  justify-center gap-2
                  rounded-xl
                  transition-colors
                "
                style={{
                  backgroundColor: "#FFF8F5",
                  border: "1.5px solid #D2AAA0",
                  color: "#A44B40",
                  boxShadow: "none",
                  fontSize: "13px",
                  fontWeight: 700,
                  opacity: signingOut ? 0.65 : 1,
                }}
              >
                <LogOut size={16} strokeWidth={1.9} />

                {signingOut ? "Nagla-logout..." : "Mag-logout"}
              </button>

              {logoutError && (
                <p
                  role="alert"
                  className="mt-2 text-center text-[12px] text-[#A44B40]"
                >
                  {logoutError}
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}