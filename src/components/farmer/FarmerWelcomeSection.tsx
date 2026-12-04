import { useEffect, useState } from "react";
import { ArrowDown } from "lucide-react";
import type { OcvasBulletinItem } from "../../lib/services/farmer";

type FarmerWelcomeSectionProps = {
  name: string | null;
  barangay: string | null;
  bulletins?: OcvasBulletinItem[];
  totalReports?: number;
  hasActiveReport?: boolean;
};

type MayaBubbleState = {
  eyebrow: string;
  message: string;
  showAdvisoryJump: boolean;
};

function buildMayaBubble(params: {
  firstName: string;
  barangay: string | null;
  bulletins: OcvasBulletinItem[];
  totalReports: number;
  hasActiveReport: boolean;
}): MayaBubbleState {
  const { firstName, barangay, bulletins, totalReports, hasActiveReport } =
    params;

  // 1. Active OCVAS advisories
  if (bulletins.length > 0) {
    const hasBarangaySpecific =
      Boolean(barangay) && bulletins.some((b) => !b.isCityWide);

    if (bulletins.length === 1) {
      return {
        eyebrow: "Paalala ng OCVAS",
        message: hasBarangaySpecific
          ? `${firstName}, may bagong paalala para sa mga magsasaka ng Brgy. ${barangay}. Silipin natin!`
          : `${firstName}, may bagong paalala ang OCVAS para sa buong lungsod. Silipin natin!`,
        showAdvisoryJump: true,
      };
    }

    return {
      eyebrow: "Mga Paalala ng OCVAS",
      message: hasBarangaySpecific
        ? `${firstName}, may ${bulletins.length} bagong paalala para sa mga magsasaka ng Brgy. ${barangay}. Silipin natin!`
        : `${firstName}, may ${bulletins.length} bagong paalala ang OCVAS. Silipin natin!`,
      showAdvisoryJump: true,
    };
  }

  // 2. New farmer (no reports yet)
  if (totalReports === 0) {
    return {
      eyebrow: "Maligayang Pagdating",
      message: barangay
        ? `Maligayang pagdating, ${firstName}! Nandito lang ako kung may problema sa inyong mga pananim sa Brgy. ${barangay}.`
        : `Maligayang pagdating, ${firstName}! Nandito lang ako kung may problema sa inyong mga pananim.`,
      showAdvisoryJump: false,
    };
  }

  // 3. Report under review
  if (hasActiveReport) {
    return {
      eyebrow: "Ulat Mo",
      message: `Natanggap na ng OCVAS ang ulat mo, ${firstName}. Kasalukuyan na itong sinusuri.`,
      showAdvisoryJump: false,
    };
  }

  // 4. Returning farmer on a calm day
  return {
    eyebrow: "Kumusta, Magsasaka!",
    message: barangay
      ? `Magandang araw, ${firstName}! Patuloy na alagaan ang inyong mga pananim sa Brgy. ${barangay}.`
      : `Magandang araw, ${firstName}! Kumusta ang inyong mga pananim?`,
    showAdvisoryJump: false,
  };
}

export default function FarmerWelcomeSection({
  name,
  barangay,
  bulletins = [],
  totalReports = 0,
  hasActiveReport = false,
}: FarmerWelcomeSectionProps) {
  const [isSmallScreen, setIsSmallScreen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setIsSmallScreen(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const displayName = name?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  const bubble = buildMayaBubble({
    firstName,
    barangay,
    bulletins,
    totalReports,
    hasActiveReport,
  });

  function scrollToAdvisories() {
    const target = document.getElementById("farmer-ocvas-advisories");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  return (
    <section
      aria-labelledby="farmer-welcome-title"
      className="relative isolate -mt-[72px] overflow-hidden bg-[#FFF8EC] pt-[72px]"
    >
      {/* Palayan background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-20 bg-cover bg-center"
        style={{
          backgroundImage: "url('/images/backgrounds/palayan.jpg')",
        }}
      />

      {/* Warm sunset overlay */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(90deg, rgba(255,235,194,0.92) 0%, rgba(255,240,211,0.73) 46%, rgba(255,248,236,0.24) 100%)",
        }}
      />

      {/* Main welcome container */}
      <div className="relative mx-auto max-w-[1450px] px-4 pb-8 pt-3 sm:px-10 sm:pb-16 sm:pt-10 lg:px-16">
        <div className="grid grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] items-center gap-2 sm:grid-cols-2 sm:gap-8">
          {/* Left: Welcome message */}
          <div className="relative z-10 min-w-0">
            <p className="mb-2.5 text-[9px] font-bold uppercase tracking-[0.08em] text-[#795D44] sm:mb-3 sm:text-sm">
              Maligayang pagdating sa ALIS'TO
            </p>

            <h1
              id="farmer-welcome-title"
              className="font-[family-name:var(--font-display)] text-[clamp(26px,7.2vw,36px)] font-extrabold leading-[1.08] tracking-tight text-[#493D50] sm:text-[64px] lg:text-[82px]"
            >
              Kumusta,
              <br />
              <span className="break-words text-[#617D30]">{firstName}!</span>
            </h1>

            <p className="mt-3.5 text-[11px] font-medium leading-[1.55] text-[#493D50] sm:mt-6 sm:max-w-[430px] sm:text-base">
              Mag-ulat at subaybayan ang iyong mga pananim upang manatiling
              handa sa mga banta.
            </p>
          </div>

          {/* Right: Maya mascot + Speech bubble */}
          <div className="relative z-10 flex min-w-0 flex-col items-center justify-end pt-4 sm:pt-16">
            <div
              role="status"
              aria-live="polite"
              className="relative z-20 mb-[-6px] w-full max-w-[208px] rounded-[16px] border border-[#E7DCC8] bg-[#FFFDF9]/95 px-3 py-2 text-center shadow-[0_8px_24px_rgba(73,61,80,0.08)] sm:max-w-[300px] sm:rounded-[22px] sm:px-5 sm:py-4"
            >
              <p className="mb-1 text-[8px] font-bold uppercase tracking-[0.06em] text-[#756353] sm:text-[10px]">
                {bubble.eyebrow}
              </p>

              <p className="text-[9.5px] font-medium leading-[1.42] text-[#493D50] sm:text-sm">
                {bubble.message}
              </p>

              {bubble.showAdvisoryJump && (
                <button
                  type="button"
                  onClick={scrollToAdvisories}
                  style={{
                    backgroundColor: "#617D30",
                    color: "#FFFAF0",
                    border: "none",
                    boxShadow: "none",
                    ...(isSmallScreen
                      ? {
                          fontSize: "10px",
                          padding: "5px 10px",
                          lineHeight: 1.1,
                        }
                      : {}),
                  }}
                  className="mt-1.5 inline-flex max-w-full cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full font-bold transition-opacity hover:opacity-90 sm:mt-2 sm:px-3.5 sm:py-1.5 sm:text-xs"
                >
                  <span>Tingnan ang abiso</span>
                  <ArrowDown
                    size={isSmallScreen ? 10 : 12}
                    strokeWidth={2.5}
                    className="shrink-0"
                    aria-hidden="true"
                  />
                </button>
              )}

              {/* Speech bubble tail */}
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] right-7 h-3.5 w-3.5 rotate-45 border-b border-r border-[#E7DCC8] bg-[#FFFDF9] sm:right-8"
              />
            </div>

            <img
              src="/images/mascot/maya-welcome.png"
              alt="Si Maya, ang mascot ng ALIS'TO"
              className="relative z-10 w-full max-w-[165px] object-contain object-bottom drop-shadow-[0_10px_18px_rgba(65,50,30,0.15)] sm:max-w-[300px] lg:max-w-[380px]"
            />
          </div>
        </div>
      </div>

      {/* Soft cream transition */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 h-14 w-full"
        style={{
          background: "linear-gradient(to bottom, transparent, #FFF8EC)",
        }}
      />
    </section>
  );
}