import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { type Profile } from "../../lib/services/profile";
import {
  OnboardingLayout,
  OnboardingStep1Welcome,
  OnboardingStep2Profile,
} from "../../components/onboarding";

export type StepNumber = 1 | 2 | 3 | 4;

type OutletContextType = {
  profile?: Profile;
};

export default function OnboardingPage() {
  const navigate = useNavigate();
  const context = useOutletContext<OutletContextType>();
  const initialProfile = context?.profile;

  const [currentStep, setCurrentStep] = useState<StepNumber>(1);
  const [profile, setProfile] = useState<Profile | undefined>(initialProfile);

  return (
    <OnboardingLayout currentStep={currentStep}>
      {/* STEP 1: WELCOME SCREEN */}
      {currentStep === 1 && (
        <OnboardingStep1Welcome
          farmerName={profile?.full_name}
          onNext={() => setCurrentStep(2)}
        />
      )}

      {/* STEP 2: COMPLETE FARMER PROFILE FORM */}
      {currentStep === 2 && (
        <OnboardingStep2Profile
          initialMobile={profile?.mobile_number}
          initialBarangay={profile?.barangay}
          initialCoords={
            profile?.latitude != null && profile?.longitude != null
              ? { latitude: profile.latitude, longitude: profile.longitude }
              : null
          }
          initialCrops={profile?.crops || []}
          onBack={() => setCurrentStep(1)}
          onSuccess={(savedData) => {
            if (profile) {
              setProfile({
                ...profile,
                ...savedData,
              });
            }
            setCurrentStep(3);
          }}
        />
      )}

      {/* STEPS 3 & 4 SCAFFOLD (To be implemented in Phases E & F) */}
      {currentStep > 2 && (
        <div className="rounded-[28px] border border-white/80 bg-alisto-surface p-8 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:p-10 text-center">
          <h2 className="text-xl font-bold text-alisto-primary sm:text-2xl">
            Hakbang {currentStep} ng 4 (Scaffold)
          </h2>
          <p className="mt-2 text-sm text-alisto-earth">
            Kumusta, {profile?.full_name || "Magsasaka"}! Na-save na ang iyong profile sa database.
            Nakahanda na ang Hakbang {currentStep} para sa susunod na phase.
          </p>

          <div className="mt-8 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentStep((s) => (s - 1) as StepNumber)}
              className="rounded-xl border border-alisto-earth/60 px-5 py-2.5 text-sm font-semibold text-alisto-primary hover:bg-alisto-primary hover:text-white"
            >
              Bumalik (Hakbang {currentStep - 1})
            </button>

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
      )}
    </OnboardingLayout>
  );
}