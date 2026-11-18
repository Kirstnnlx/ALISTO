import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import { submitClass } from "../auth/AuthStyles";

type OnboardingStep4ReadyProps = {
  farmerName?: string | null;
  barangay?: string | null;
  crops?: string[];
  onBack: () => void;
  onFinish: () => Promise<void>;
};

export default function OnboardingStep4Ready({
  farmerName,
  barangay,
  crops = [],
  onBack,
  onFinish,
}: OnboardingStep4ReadyProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayName = farmerName?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  // handle final completion click
  async function handleCompleteClick() {
    setError(null);
    setSubmitting(true);
    try {
      await onFinish();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "May naganap na error sa pagtatapos ng onboarding. Subukan muli."
      );
      setSubmitting(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[24px] border border-white/80 bg-alisto-surface p-4 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:rounded-[28px] sm:p-6 md:p-8 lg:p-10">
      {/* top grid: celebration message and maya mascot */}
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8 lg:gap-10">
        {/* left column: readiness headline and farm summary */}
        <div className="md:col-span-7">
          <h1 className="mt-2.5 font-display text-xl font-extrabold tracking-tight text-alisto-primary sm:text-2xl md:text-3xl lg:text-4xl">
            Kumpleto na ang Iyong Rehistrasyon,{" "}
            <span className="text-alisto-leaf">{firstName}</span>!
          </h1>

          <p className="mt-2 text-xs leading-relaxed text-alisto-earth sm:text-sm md:text-base">
            Matagumpay mong naibahagi ang impormasyon ng iyong sakahan at natutunan
            ang mahahalagang bahagi ng ALIS&apos;TO. Handa ka nang simulan ang pagsubaybay
            at pag-aalaga sa iyong mga pananim.
          </p>

          {/* farm readiness summary cards */}
          <div className="mt-5 space-y-2.5 sm:mt-6 sm:space-y-3">
            {/* item 1: farm location and registered crops */}
            <div className="flex items-start gap-3 rounded-2xl border border-alisto-surface-border bg-white/80 p-3 shadow-2xs sm:p-3.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#EBF2DD] text-alisto-leaf sm:h-8 sm:w-8">
                <MapPin size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-alisto-primary sm:text-sm">
                  Rehistradong Sakahan
                </p>
                <p className="text-[11px] text-alisto-earth sm:text-xs">
                  {barangay ? `Brgy. ${barangay}, Batangas City` : "Batangas City"}
                </p>

                {crops.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {crops.map((c) => (
                      <span
                        key={c}
                        className="inline-flex items-center gap-1 rounded-full bg-alisto-pill-bg px-2 py-0.5 text-[10px] font-semibold text-alisto-primary sm:text-[11px]"
                      >
                        <Sprout size={11} className="text-alisto-leaf" />
                        <span>{c}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* item 2: reporting capability */}
            <div className="flex items-start gap-3 rounded-2xl border border-alisto-surface-border bg-white/80 p-3 shadow-2xs sm:p-3.5">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#FFF0D5] text-[#B3681E] sm:h-8 sm:w-8">
                <ShieldCheck size={17} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-alisto-primary sm:text-sm">
                  Protektadong Sakahan
                </p>
                <p className="text-[11px] leading-relaxed text-alisto-earth sm:text-xs">
                  Mabilis nang makakapag-ulat kapag may napansing peste o sakit sa tanim
                  at makakatanggap ng payo mula sa mga eksperto.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* right column: maya mascot and celebration bubble */}
        <div className="flex flex-col items-center justify-center md:col-span-5">
          <div className="relative flex flex-col items-center">
            {/* maya speech bubble */}
            <div className="relative mb-3 max-w-[280px] rounded-[22px] border border-alisto-bubble-border bg-alisto-bubble-bg px-4 py-3 text-center shadow-[0_8px_25px_rgba(73,61,80,0.08)] sm:max-w-[300px] sm:px-5 sm:py-3.5">
              <p className="text-xs font-semibold leading-relaxed text-alisto-primary sm:text-sm">
                Isang karangalan ang makasama ka,{" "}
                <strong className="font-extrabold text-alisto-leaf">{firstName}</strong>!
                Magtulungan tayo para sa mas masaganang ani.
              </p>
              {/* bubble tail */}
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-alisto-bubble-border bg-alisto-bubble-bg"
              />
            </div>

            {/* maya mascot illustration */}
            <img
              src="/images/mascot/maya-welcome.png"
              alt="Maya, masayang bumabati sa magsasaka"
              className="h-44 w-auto object-contain drop-shadow-[0_12px_20px_rgba(73,61,80,0.18)] sm:h-52 md:h-56 lg:h-64"
            />
          </div>
        </div>
      </div>

      {/* error banner */}
      {error && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700 sm:text-sm">
          {error}
        </div>
      )}

      {/* bottom actions navigation */}
      <div className="mt-6 pt-4 sm:mt-8 sm:pt-5">
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-alisto-earth transition hover:bg-[#F4F1EA] disabled:opacity-50 sm:w-auto sm:py-3 sm:text-sm"
          >
            <ArrowLeft size={16} />
            <span>Bumalik sa Hakbang 3</span>
          </button>

          <button
            type="button"
            onClick={handleCompleteClick}
            disabled={submitting}
            className={`w-full sm:w-auto sm:min-w-[240px] ${submitClass} py-3 text-xs shadow-md sm:py-3.5 sm:text-sm`}
          >
            {submitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Kinukumpleto ang Rehistrasyon...</span>
              </>
            ) : (
              <>
                <span>Pumunta sa Aking Dashboard</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
