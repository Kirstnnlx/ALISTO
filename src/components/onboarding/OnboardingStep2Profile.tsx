import { useState, useMemo, type FormEvent } from "react";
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
import {
  inputClass,
  labelClass,
  submitClass,
  errorClass,
} from "../auth/AuthStyles";
import AlistoLoadingScreen from "../common/AlistoLoadingScreen";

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

  function toggleCrop(value: string) {
    setSelectedCrops((prev) =>
      prev.includes(value)
        ? prev.filter((item) => item !== value)
        : [...prev, value],
    );

    setFieldErrors((prev) => ({ ...prev, crops: undefined }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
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

  // FULL-SCREEN LOADING

  if (loading) {
    return (
      <AlistoLoadingScreen message="Nirerehistro ang impormasyon ng iyong sakahan..." />
    );
  }

  return (
    <div className="rounded-[28px] border border-white/80 bg-alisto-surface p-6 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:p-8 lg:p-10">
      {/* header */}
      <div className="mb-7">
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-alisto-primary sm:text-3xl">
          Ibahagi ang tungkol sa iyong sakahan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-alisto-earth">
          Ibahagi sa amin ang ilang impormasyon para mabigyan ka ng angkop na
          payo at babala tungkol sa iyong mga pananim.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* mobile number */}
        <div>
          <label htmlFor="mobile" className={labelClass}>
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
              setFieldErrors((prev) => ({ ...prev, mobile: undefined }));
            }}
            placeholder="09XX XXX XXXX"
            aria-invalid={Boolean(fieldErrors.mobile)}
            className={inputClass}
          />
          {fieldErrors.mobile && (
            <p role="alert" className={errorClass}>
              <CircleAlert size={15} />
              {fieldErrors.mobile}
            </p>
          )}
        </div>

        {/* barangay */}
        <div>
          <label htmlFor="barangay" className={labelClass}>
            Barangay
            <span className="ml-1 text-alisto-danger">*</span>
          </label>
          <BarangaySelect
            value={barangay}
            onChange={(value) => {
              setBarangay(value);
              setFieldErrors((prev) => ({ ...prev, barangay: undefined }));
            }}
          />
          {fieldErrors.barangay && (
            <p role="alert" className={errorClass}>
              <CircleAlert size={15} />
              {fieldErrors.barangay}
            </p>
          )}
        </div>

        {/* farm Location */}
        <div>
          <label className={labelClass}>
            Lokasyon ng iyong sakahan
            <span className="ml-1 text-alisto-danger">*</span>
          </label>
          <FarmLocationPicker
            value={coords}
            onChange={(value) => {
              setCoords(value);
              setFieldErrors((prev) => ({ ...prev, coords: undefined }));
            }}
            error={fieldErrors.coords}
          />
        </div>

        {/* crops */}
        <div>
          <div className="mb-3 flex items-center justify-between gap-2">
            <label className={labelClass}>
              Mga pananim na itinatanim
              <span className="ml-1 text-alisto-danger">*</span>
            </label>

            <span className="shrink-0 text-xs font-semibold text-alisto-muted">
              {selectedCrops.length} napili
            </span>
          </div>

          {/* selected crops */}
          {selectedCrops.length > 0 && (
            <div className="mb-4">
              <p className="mb-2 text-xs font-semibold text-alisto-earth">
                Mga napili mo
              </p>

              <div className="flex flex-wrap gap-2">
                {selectedCrops.map((value) => {
                  const crop = CROPS.find((item) => item.value === value);

                  return (
                    <span
                      key={value}
                      className="inline-flex items-center gap-1.5 rounded-full bg-alisto-primary px-3 py-2 text-xs font-semibold text-white"
                    >
                      {crop?.label || value}

                      <button
                        type="button"
                        onClick={() => toggleCrop(value)}
                        aria-label={`Alisin ang ${crop?.label || value}`}
                        className="rounded-full hover:bg-white/20"
                      >
                        <X size={14} />
                      </button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* popular crops */}
          <p className="mb-2 text-xs font-semibold text-alisto-earth">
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
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${
                    isSelected
                      ? "border-alisto-leaf bg-alisto-leaf text-white"
                      : "border-alisto-stepper-line bg-white text-alisto-primary hover:bg-[#F4F1EA]"
                  }`}
                >
                  {isSelected && <Check size={14} />}
                  {crop.label.split(" (")[0]}
                </button>
              );
            })}
          </div>

          {/* search other crops */}
          <div className="mt-4">
            <label
              htmlFor="crop-search"
              className="mb-2 block text-xs font-semibold text-alisto-earth"
            >
              Iba pang pananim
            </label>

            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-alisto-muted"
              />

              <input
                id="crop-search"
                type="text"
                value={cropSearch}
                onChange={(e) => setCropSearch(e.target.value)}
                placeholder="Hanapin ang iyong pananim..."
                className={`${inputClass} pl-10`}
              />
            </div>

            {cropSearch.trim() && (
              <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-alisto-stepper-line bg-white p-2">
                {filteredCrops.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {filteredCrops.map((crop) => {
                      const isSelected = selectedCrops.includes(crop.value);

                      return (
                        <button
                          key={crop.value}
                          type="button"
                          onClick={() => toggleCrop(crop.value)}
                          aria-pressed={isSelected}
                          className={`rounded-lg px-3 py-2 text-xs font-medium ${
                            isSelected
                              ? "bg-alisto-leaf text-white"
                              : "bg-[#F7F5F0] text-alisto-earth hover:bg-[#ECE8DF]"
                          }`}
                        >
                          {isSelected && "✓ "}
                          {crop.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="p-3 text-center text-xs text-alisto-muted">
                    Walang nahanap na pananim.
                  </p>
                )}
              </div>
            )}
          </div>

          {fieldErrors.crops && (
            <p role="alert" className={errorClass}>
              <CircleAlert size={15} />
              {fieldErrors.crops}
            </p>
          )}
        </div>

        {/* FORM ERROR */}
        {formError && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-xs font-semibold text-alisto-danger"
          >
            <CircleAlert size={17} />
            {formError}
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex flex-col-reverse items-center justify-between gap-3 pt-5 sm:flex-row">
          <button
            type="button"
            onClick={onBack}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-alisto-earth transition hover:bg-[#F4F1EA] disabled:opacity-50"
          >
            <ArrowLeft size={16} />
            Bumalik
          </button>

          <button
            type="submit"
            disabled={loading}
            className={`w-full sm:w-auto sm:min-w-55 ${submitClass} shadow-md`}
          >
            <span>{loading ? "Sine-save..." : "I-save at Magpatuloy"}</span>

            {!loading && <ArrowRight size={17} />}
          </button>
        </div>
      </form>
    </div>
  );
}
