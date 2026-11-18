import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getMyProfile, isOnboardingComplete, type Profile } from "../../lib/services/profile";
import { OnboardingLayout } from "../../components/onboarding";

export type StepNumber = 1 | 2 | 3 | 4;

export default function OnboardingPage() {
    const navigate = useNavigate();
    const [currentStep, setCurrentStep] = useState<StepNumber>(1);
    const [profile, setProfile] = useState<Profile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;

        async function loadFarmerProfile() {
            try {
                const p = await getMyProfile();
                if (!active) return;

                if (!p) {
                    navigate("/login", { replace: true });
                    return;
                }

                // if farmer has already finished onboarding, send to dashboard
                if (isOnboardingComplete(p)) {
                    navigate("/farmer/dashboard", { replace: true });
                    return;
                }

                setProfile(p);
            } catch (err) {
                console.error("Failed to load profile in OnboardingPage:", err);
            } finally {
                if (active) setLoading(false);
            }
        }

        void loadFarmerProfile();

        return () => {
            active = false;
        };
    }, [navigate]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#E3DAD8] text-[#493D50]">
                <p className="text-sm font-semibold">Ikinakarga ang iyong onboarding...</p>
            </div>
        );
    }

    return (
        <OnboardingLayout currentStep={currentStep}>
            <div className="rounded-[28px] border border-white/80 bg-[#FAF9F5] p-8 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:p-10 text-center">
                <h2 className="text-xl font-bold text-alisto-primary sm:text-2xl">
                    Hakbang {currentStep} ng 4 (Scaffold)
                </h2>
                <p className="mt-2 text-sm text-alisto-earth">
                    Kumusta, {profile?.full_name || "Magsasaka"}! Nakakabit na ang layout at routing para sa Hakbang {currentStep}.
                </p>

                <div className="mt-8 flex justify-center gap-3">
                    {currentStep > 1 && (
                        <button
                            type="button"
                            onClick={() => setCurrentStep((s) => (s - 1) as StepNumber)}
                            className="rounded-xl border border-alisto-earth/60 px-5 py-2.5 text-sm font-semibold text-alisto-primary hover:bg-alisto-primary hover:text-white"
                        >
                            Bumalik
                        </button>
                    )}
                    {currentStep < 4 ? (
                        <button
                            type="button"
                            onClick={() => setCurrentStep((s) => (s + 1) as StepNumber)}
                            className="rounded-xl bg-alisto-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-alisto-plum shadow-md"
                        >
                            Susunod (Hakbang {currentStep + 1})
                        </button>
                    ) : (
                        <button
                            type="button"
                            onClick={() => navigate("/farmer/dashboard")}
                            className="rounded-xl bg-alisto-success px-6 py-2.5 text-sm font-bold text-white shadow-md"
                        >
                            Tapos na (Pumunta sa Dashboard)
                        </button>
                    )}
                </div>
            </div>
        </OnboardingLayout>
    );
}