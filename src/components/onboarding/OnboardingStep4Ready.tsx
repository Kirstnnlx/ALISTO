
import { useState } from "react";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { submitClass } from "../auth/AuthStyles";

type OnboardingStep4ReadyProps = {
  farmerName?: string | null;
  barangay?: string | null;
  crops?: string[];
  onBack: () => void;
  onFinish: () => Promise<void>;
};

/* =========================================
   MULTICOLORED SVG ILLUSTRATIONS
========================================= */

function FarmIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14"
      fill="none"
      aria-hidden="true"
    >
      {/* Farm land */}
      <path
        d="M8 45L32 33L56 45V55H8V45Z"
        fill="#D9B17A"
      />
      <path
        d="M8 45L32 33L56 45"
        stroke="#B5824E"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Farmhouse */}
      <rect
        x="20"
        y="25"
        width="24"
        height="22"
        rx="2"
        fill="#FFF4DE"
        stroke="#B5824E"
        strokeWidth="2"
      />
      <path
        d="M16 26L32 13L48 26"
        fill="#E6A16C"
        stroke="#B96E4D"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <rect
        x="29"
        y="34"
        width="7"
        height="13"
        rx="1"
        fill="#B5824E"
      />

      {/* Crops */}
      <path
        d="M11 53V42M11 46L6 42M11 46L16 41"
        stroke="#5C8D3E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M53 53V42M53 46L48 42M53 46L58 41"
        stroke="#5C8D3E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <ellipse cx="7" cy="42" rx="5" ry="3" fill="#A7C96A" />
      <ellipse cx="16" cy="41" rx="5" ry="3" fill="#76A853" />
      <ellipse cx="48" cy="42" rx="5" ry="3" fill="#A7C96A" />
      <ellipse cx="57" cy="41" rx="5" ry="3" fill="#76A853" />

      {/* Sun */}
      <circle cx="51" cy="12" r="6" fill="#F8C95C" />
    </svg>
  );
}

function ReportingIllustration() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-14 w-14"
      fill="none"
      aria-hidden="true"
    >
      {/* Report sheet */}
      <rect
        x="13"
        y="10"
        width="38"
        height="46"
        rx="6"
        fill="#FFF9ED"
        stroke="#79618D"
        strokeWidth="2.5"
      />
      <rect
        x="23"
        y="6"
        width="18"
        height="9"
        rx="3"
        fill="#C9B6D6"
      />

      {/* Report entries */}
      <circle cx="23" cy="27" r="5" fill="#A7C96A" />
      <path
        d="M20.5 27L22.5 29L26 25"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M33 27H43"
        stroke="#79618D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      <circle cx="23" cy="42" r="5" fill="#F2BD7D" />
      <path
        d="M23 39V42L25 44"
        stroke="#A97540"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M33 42H43"
        stroke="#79618D"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CropIllustration() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-3.5 w-3.5 shrink-0"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 20V8"
        stroke="#607F14"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M12 14C6 14 4 11 4 7C9 7 12 10 12 14Z"
        fill="#A7C96A"
        stroke="#607F14"
        strokeWidth="1.5"
      />
      <path
        d="M12 11C12 6 16 4 20 4C20 9 17 11 12 11Z"
        fill="#76A853"
        stroke="#607F14"
        strokeWidth="1.5"
      />
      <path
        d="M7 20H17"
        stroke="#B5824E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* =========================================
   MAIN COMPONENT
========================================= */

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

  async function handleCompleteClick() {
    if (submitting) return;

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
    <div className="relative overflow-hidden rounded-[26px] border border-[#E8DDCC] bg-[#FFFDF9] p-5 shadow-[0_18px_55px_rgba(73,61,80,0.08)] sm:rounded-[30px] sm:p-8 lg:p-10">
      {/* =====================================
          COMPLETION HEADING
      ===================================== */}
      <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10">
        <div>
          <h1 className="font-display text-[clamp(26px,6vw,40px)] font-extrabold leading-[1.18] tracking-tight text-[#493D50]">
            Kumpleto na ang Iyong Rehistrasyon,{" "}
            <span className="text-[#607F14]">
              {firstName}
            </span>
            !
          </h1>

          <p className="mt-3 max-w-[520px] text-[13px] leading-[1.75] text-[#795D44] sm:text-[15px]">
            Handa na ang iyong account sa ALIS'TO.
            Maaari mo nang tuklasin ang mga serbisyong
            makatutulong sa iyong sakahan.
          </p>

          {/* =====================================
              FARM SUMMARY CARDS
          ===================================== */}
          <div className="mt-6 space-y-3">
            {/* Registered farm */}
            <article className="rounded-[18px] border border-[#E5D9C9] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[15px] bg-[#F4E8D8] sm:h-[72px] sm:w-[72px]">
                  <FarmIllustration />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[15px] font-bold leading-snug text-[#493D50] sm:text-[16px]">
                    Rehistradong Sakahan
                  </h2>

                  <p className="mt-1 text-[12px] leading-relaxed text-[#795D44] sm:text-[13px]">
                    {barangay
                      ? `Brgy. ${barangay}, Batangas City`
                      : "Batangas City"}
                  </p>

                  {crops.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {crops.map((crop) => (
                        <span
                          key={crop}
                          className="inline-flex items-center gap-1 rounded-full border border-[#E7DDD1] bg-[#F8F4EE] px-2.5 py-1 text-[10px] font-medium text-[#493D50] sm:text-[11px]"
                        >
                          <CropIllustration />
                          {crop}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </article>

            {/* Reporting and tracking */}
            <article className="rounded-[18px] border border-[#E5D9C9] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-4">
                <div className="flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-[15px] bg-[#F4E8D8] sm:h-[72px] sm:w-[72px]">
                  <ReportingIllustration />
                </div>

                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-[15px] font-bold leading-snug text-[#493D50] sm:text-[16px]">
                    Pag-uulat at Pagsubaybay
                  </h2>

                  <p className="mt-1 text-[12px] leading-[1.6] text-[#795D44] sm:text-[13px]">
                    Mag-ulat ng peste o sakit, humingi ng tulong,
                    at subaybayan ang iyong ulat.
                  </p>
                </div>
              </div>
            </article>
          </div>
        </div>

        {/* =====================================
            MAYA MASCOT WITH GOLDEN AURA
        ===================================== */}
        <div className="relative flex flex-col items-center justify-center">
          {/* Speech bubble */}
          <div className="relative z-20 w-full max-w-[310px] rounded-[18px] border border-[#EBD8BA] bg-[#FFFBF4] px-4 py-3 text-center shadow-[0_6px_20px_rgba(73,61,80,0.06)]">
            <p className="text-[12px] font-semibold leading-[1.65] text-[#493D50] sm:text-[13px]">
              Isang karangalan ang makasama ka,{" "}
              <strong className="font-extrabold text-[#607F14]">
                {firstName}
              </strong>
              ! Magtulungan tayo para sa mas
              masaganang ani.
            </p>

            <span
              aria-hidden="true"
              className="absolute -bottom-[7px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b border-r border-[#EBD8BA] bg-[#FFFBF4]"
            />
          </div>

          {/* Maya illustration and golden aura */}
          <div className="relative mt-4 flex h-[205px] w-full items-center justify-center sm:h-[235px] lg:h-[260px]">
            {/* Outer golden glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[220px] w-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F8C96A]/35 blur-[45px] sm:h-[270px] sm:w-[270px]"
            />

            {/* Inner warm glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[165px] w-[165px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#FFE1A0]/65 blur-[25px] sm:h-[200px] sm:w-[200px]"
            />

            {/* Soft circular halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[175px] w-[175px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#EBC47B]/35 bg-gradient-to-br from-[#FFF1CC]/60 via-[#F8DBA0]/25 to-transparent sm:h-[210px] sm:w-[210px]"
            />

            {/* Ground shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 h-[22px] w-[130px] rounded-full bg-[#A9794A]/15 blur-xl"
            />

            {/* Original Maya mascot */}
            <img
              src="/images/mascot/maya-welcome.png"
              alt="Maya, masayang bumabati sa magsasaka"
              className="relative z-10 h-full w-auto max-w-full object-contain drop-shadow-[0_12px_16px_rgba(73,61,80,0.15)]"
            />
          </div>
        </div>
      </div>

      {/* =====================================
          ERROR MESSAGE
      ===================================== */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-3 text-[12px] font-semibold text-red-700 sm:text-sm"
        >
          {error}
        </div>
      )}

      {/* =====================================
          BOTTOM NAVIGATION
      ===================================== */}
      <div className="mt-7 border-t border-[#EDE2D3] pt-6">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBack}
            disabled={submitting}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[12px] font-semibold text-[#795D44] transition-colors hover:bg-[#F4F1EA] disabled:opacity-50 sm:w-auto sm:text-sm"
          >
            <ArrowLeft size={16} />
            Bumalik sa Hakbang 3
          </button>

          <button
            type="button"
            onClick={handleCompleteClick}
            disabled={submitting}
            className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] ${submitClass} px-6 py-3 text-[13px] font-bold shadow-[0_5px_12px_rgba(73,61,80,0.18)] disabled:opacity-60 sm:w-auto sm:min-w-[240px] sm:text-sm`}
          >
            {submitting ? (
              <>
                <Loader2
                  size={18}
                  className="animate-spin"
                />
                <span>Kinukumpleto ang Rehistrasyon...</span>
              </>
            ) : (
              <>
                <span>Pumunta sa Home</span>
                <ArrowRight size={17} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
