import type { ReactNode } from "react";
import { Check, Sprout } from "lucide-react";

type OnboardingLayoutProps = {
  currentStep: 1 | 2 | 3 | 4;
  children: ReactNode;
};

const TOTAL_STEPS = 4;

const STEPS: { step: 1 | 2 | 3 | 4; label: string; shortLabel: string }[] = [
  { step: 1, label: "Maligayang Pagdating", shortLabel: "Welcome" },
  { step: 2, label: "Impormasyon sa Sakahan", shortLabel: "Sakahan" },
  { step: 3, label: "Paano Gamitin", shortLabel: "Gabay" },
  { step: 4, label: "Handa Na", shortLabel: "Tapos" },
];

export default function OnboardingLayout({
  currentStep,
  children,
}: OnboardingLayoutProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden bg-alisto-bg text-alisto-text">
      {/* background ambient gradient */}
      <div
        aria-hidden="true"
        className="fixed inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 10% 10%, rgba(73, 61, 80, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse at 90% 15%, rgba(166, 111, 102, 0.25) 0%, transparent 52%),
            radial-gradient(ellipse at 85% 90%, rgba(162, 167, 123, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse at 10% 95%, rgba(102, 91, 73, 0.25) 0%, transparent 55%),
            linear-gradient(135deg, #D8D0D9 0%, #E3D8D0 45%, #E6D8D1 75%, #DCE0D1 100%)
          `,
        }}
      />

      {/* header */}
      <header className="relative z-10 px-6 pt-6 pb-2 md:px-12 lg:px-16">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-primary text-[#F4F2EA] shadow-md">
              <Sprout size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="font-display text-xl font-bold tracking-[0.12em] text-alisto-primary">
                ALIS&apos;TO
              </p>
              <p className="text-[10px] tracking-wide text-alisto-earth">
                Kaagapay ng mga magsasakang Pilipino
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-alisto-primary shadow-xs backdrop-blur-xs">
              Hakbang <strong className="font-bold">{currentStep}</strong> ng {TOTAL_STEPS}
            </span>
          </div>
        </div>
      </header>

      {/* numbered circular stepper pogress bar */}
      <div
        role="navigation"
        aria-label="Onboarding Steps"
        className="relative z-10 px-4 pt-5 pb-2 md:px-12 lg:px-16"
      >
        <div className="mx-auto max-w-2xl">
          <div className="grid grid-cols-4">
            {STEPS.map((item, idx) => {
              const isCompleted = item.step < currentStep;
              const isCurrent = item.step === currentStep;

              return (
                <div key={item.step} className="relative flex flex-col items-center">
                  {/* left half connecting line */}
                  {idx > 0 && (
                    <div
                      aria-hidden="true"
                      className={`absolute top-5 right-1/2 left-0 h-[3px] -translate-y-1/2 transition-colors duration-500 sm:top-[22px] ${item.step <= currentStep ? "bg-alisto-success" : "bg-alisto-stepper-line/70"
                        }`}
                    />
                  )}

                  {/* right half connecting line */}
                  {idx < TOTAL_STEPS - 1 && (
                    <div
                      aria-hidden="true"
                      className={`absolute top-5 right-0 left-1/2 h-[3px] -translate-y-1/2 transition-colors duration-500 sm:top-[22px] ${item.step < currentStep ? "bg-alisto-success" : "bg-alisto-stepper-line/70"
                        }`}
                    />
                  )}

                  {/* step Node */}
                  <div
                    aria-current={isCurrent ? "step" : undefined}
                    className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold transition-all duration-300 sm:h-11 sm:w-11 sm:text-base ${isCompleted
                      ? "bg-alisto-success text-white shadow-md shadow-alisto-success/25"
                      : isCurrent
                        ? "scale-105 bg-alisto-primary text-white shadow-lg shadow-alisto-primary/30 ring-4 ring-alisto-primary/20"
                        : "border-2 border-alisto-stepper-line bg-white text-alisto-muted"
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

                  {/* step label */}
                  <span
                    className={`mt-2.5 max-w-[130px] text-center text-[11px] leading-tight font-semibold transition-colors duration-200 sm:text-xs ${isCurrent
                      ? "font-bold text-alisto-primary"
                      : isCompleted
                        ? "text-alisto-success"
                        : "text-alisto-muted/70"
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

      {/* main Content */}
      <main className="relative z-10 px-4 py-6 sm:px-6 md:px-12 lg:px-16">
        <div className="mx-auto max-w-4xl">
          {children}
        </div>
      </main>
    </div>
  );
}