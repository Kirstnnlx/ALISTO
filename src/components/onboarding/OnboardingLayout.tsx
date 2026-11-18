import type { ReactNode } from "react";
import { Sprout } from "lucide-react";

type OnboardingLayoutProps = {
    currentStep: 1 | 2 | 3 | 4;
    children: ReactNode;
};

const TOTAL_STEPS = 4;

const STEP_LABELS: Record<number, string> = {
    1: "Maligayang Pagdating",
    2: "Impormasyon sa Sakahan",
    3: "Paano Gamitin",
    4: "Handa Na",
};

export default function OnboardingLayout({
    currentStep,
    children,
}: OnboardingLayoutProps) {
    return (
        <div className="relative min-h-screen overflow-x-hidden bg-[#E3DAD8] text-[#302D29]">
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

            {/*  header  */}
            <header className="relative z-10 px-6 pt-6 pb-4 md:px-12 lg:px-16">
                <div className="mx-auto flex max-w-5xl items-center justify-between">
                    {/* brand */}
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-alisto-primary text-[#F4F2EA] shadow-md">
                            <Sprout size={22} aria-hidden="true" />
                        </div>
                        <div>
                            <p className="text-xl font-bold tracking-[0.12em] text-alisto-primary font-display">
                                ALIS&apos;TO
                            </p>
                            <p className="text-[10px] tracking-wide text-alisto-earth">
                                Kaagapay ng mga magsasakang Pilipino
                            </p>
                        </div>
                    </div>

                    {/* step counter */}
                    <p
                        aria-label={`Hakbang ${currentStep} ng ${TOTAL_STEPS}: ${STEP_LABELS[currentStep]}`}
                        className="text-xs font-semibold text-alisto-earth"
                    >
                        Hakbang{" "}
                        <span className="font-bold text-alisto-primary">{currentStep}</span>
                        {" "}ng {TOTAL_STEPS}
                    </p>
                </div>
            </header>

            {/*  progress bar  */}
            <div
                role="progressbar"
                aria-valuenow={currentStep}
                aria-valuemin={1}
                aria-valuemax={TOTAL_STEPS}
                aria-label="Progreso ng onboarding"
                className="relative z-10 px-6 md:px-12 lg:px-16"
            >
                <div className="mx-auto max-w-5xl">
                    <div className="flex gap-1.5">
                        {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((n) => (
                            <div
                                key={n}
                                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${n <= currentStep ? "bg-alisto-primary" : "bg-alisto-border"
                                    }`}
                            />
                        ))}
                    </div>

                    {/* step label below the bar */}
                    <p className="mt-2 text-[11px] font-semibold text-alisto-earth">
                        {STEP_LABELS[currentStep]}
                    </p>
                </div>
            </div>

            {/*  main content  */}
            <main className="relative z-10 px-4 py-8 sm:px-6 md:px-12 lg:px-16">
                <div className="mx-auto max-w-5xl">
                    {children}
                </div>
            </main>
        </div>
    );
}
