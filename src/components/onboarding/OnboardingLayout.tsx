import type { ReactNode } from "react";
import { Check } from "lucide-react";

type OnboardingLayoutProps = {
  currentStep: 1 | 2 | 3 | 4;
  children: ReactNode;
};

const TOTAL_STEPS = 4;

const LOGO_PATH = "/images/branding/ALISTO%20logo.png";
const OCVAS_LOGO_PATH = "/images/office/OCVAS-logo.png";

const STEPS: {
  step: 1 | 2 | 3 | 4;
  label: string;
  shortLabel: string;
}[] = [
  {
    step: 1,
    label: "Maligayang Pagdating",
    shortLabel: "Welcome",
  },
  {
    step: 2,
    label: "Impormasyon sa Sakahan",
    shortLabel: "Sakahan",
  },
  {
    step: 3,
    label: "Paano Gamitin",
    shortLabel: "Gabay",
  },
  {
    step: 4,
    label: "Handa Na",
    shortLabel: "Tapos",
  },
];

export default function OnboardingLayout({
  currentStep,
  children,
}: OnboardingLayoutProps) {
  return (
    <div className="relative isolate min-h-screen overflow-x-hidden bg-[#FFFDF8] text-[#493D50]">
      {/* Same warm background as Login Page */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: `
            radial-gradient(
              ellipse 85% 650px at 0% 0%,
              rgba(255, 209, 139, 0.78) 0%,
              rgba(255, 226, 173, 0.55) 28%,
              rgba(255, 240, 212, 0.28) 58%,
              transparent 100%
            ),
            radial-gradient(
              ellipse 95% 80% at 100% 100%,
              rgba(255, 209, 139, 0.68) 0%,
              rgba(255, 228, 183, 0.46) 28%,
              rgba(255, 241, 216, 0.24) 55%,
              transparent 100%
            ),
            #FFFDF8
          `,
        }}
      />

      {/* Official OCVAS + ALIS'TO branding */}
      <header className="relative z-10 px-5 py-5 sm:px-8 md:px-12 lg:px-16">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-start">
          <div className="flex min-w-0 flex-col items-start">
            <div className="flex items-center gap-0">
              {/* OCVAS Logo */}
              <div className="relative flex h-[42px] w-[52px] shrink-0 items-center justify-center overflow-hidden sm:h-[52px] sm:w-[64px]">
                <img
                  src={OCVAS_LOGO_PATH}
                  alt="OCVAS Logo"
                  className="absolute left-1/2 top-1/2 w-[92px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain sm:w-[112px]"
                />
              </div>

              {/* Divider */}
              <div
                aria-hidden="true"
                className="h-8 w-px shrink-0 bg-[#D8CCC0] sm:h-10"
              />

              {/* ALIS'TO Logo */}
              <img
                src={LOGO_PATH}
                alt="ALIS'TO"
                className="-ml-1 h-10 w-auto max-w-full object-contain object-left sm:h-[52px]"
              />
            </div>

            <p className="mt-2 text-[10px] font-medium tracking-[0.02em] text-[#795D44] sm:text-[11px]">
              Kaagapay ng mga magsasakang Pilipino
            </p>
          </div>
        </div>
      </header>

      {/* Four-step onboarding progress */}
      <div
        role="navigation"
        aria-label="Mga Hakbang sa Pagpaparehistro"
        className="relative z-10 px-4 pb-2 pt-5 md:px-12 lg:px-16"
      >
        <div className="mx-auto max-w-2xl">
          <div className="grid grid-cols-4">
            {STEPS.map((item, idx) => {
              const isCompleted = item.step < currentStep;
              const isCurrent = item.step === currentStep;

              return (
                <div
                  key={item.step}
                  className="relative flex flex-col items-center"
                >
                  {/* Left connecting line */}
                  {idx > 0 && (
                    <div
                      aria-hidden="true"
                      className={`absolute left-0 right-1/2 top-5 h-[3px] -translate-y-1/2 transition-colors duration-500 sm:top-[22px] ${
                        item.step <= currentStep
                          ? "bg-[#607F14]"
                          : "bg-[#D8CBB8]"
                      }`}
                    />
                  )}

                  {/* Right connecting line */}
                  {idx < TOTAL_STEPS - 1 && (
                    <div
                      aria-hidden="true"
                      className={`absolute left-1/2 right-0 top-5 h-[3px] -translate-y-1/2 transition-colors duration-500 sm:top-[22px] ${
                        item.step < currentStep
                          ? "bg-[#607F14]"
                          : "bg-[#D8CBB8]"
                      }`}
                    />
                  )}

                  {/* Step circle */}
                  <div
                    aria-current={isCurrent ? "step" : undefined}
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 sm:h-11 sm:w-11 sm:text-base ${
                      isCompleted
                        ? "bg-[#607F14] text-white shadow-md shadow-[#607F14]/25"
                        : isCurrent
                          ? "scale-105 bg-[#493D50] text-white shadow-lg shadow-[#493D50]/30 ring-4 ring-[#493D50]/15"
                          : "border-2 border-[#D8CBB8] bg-[#FFFDF8] text-[#92774F]"
                    }`}
                  >
                    {isCompleted ? (
                      <Check
                        size={20}
                        strokeWidth={2.8}
                        className="animate-in zoom-in-50"
                        aria-label={`Hakbang ${item.step} tapos na`}
                      />
                    ) : (
                      <span>{item.step}</span>
                    )}
                  </div>

                  {/* Step label */}
                  <span
                    className={`mt-2.5 max-w-[130px] text-center text-[11px] font-semibold leading-tight transition-colors duration-200 sm:text-xs ${
                      isCurrent
                        ? "font-bold text-[#493D50]"
                        : isCompleted
                          ? "text-[#607F14]"
                          : "text-[#92774F]"
                    }`}
                  >
                    <span className="hidden sm:inline">{item.label}</span>
                    <span className="sm:hidden">{item.shortLabel}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main onboarding content */}
      <main className="relative z-10 px-4 py-6 sm:px-6 md:px-12 lg:px-16">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
