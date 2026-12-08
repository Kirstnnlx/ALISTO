import { useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import { completeOnboarding, type Profile } from "../../lib/services/profile";

import {
  OnboardingLayout,
  OnboardingStep1Welcome,
  OnboardingStep2Profile,
  OnboardingStep3Tutorial,
  OnboardingStep4Ready,
} from "../../components/onboarding";

import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";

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

  const [isFinishing, setIsFinishing] = useState(false);

  // COMPLETE ONBOARDING

  async function handleFinish() {
    if (isFinishing) return;

    setIsFinishing(true);

    try {
      const res = await completeOnboarding();

      if (res.error) {
        throw new Error(res.error);
      }

      navigate("/farmer/dashboard", { replace: true });
    } finally {
      setIsFinishing(false);
    }
  }

  return (
    <>
      {/* OFFICIAL ALIS'TO LOADING SCREEN */}

      {isFinishing && (
        <AlistoLoadingScreen message="Inihahanda ang iyong unang pagbisita sa ALIS'TO..." />
      )}

      {/* ONBOARDING CONTENT */}

      <div
        style={{
          display: isFinishing ? "none" : "contents",
        }}
      >
        <OnboardingLayout currentStep={currentStep}>
          {/* STEP 1: WELCOME SCREEN */}

          {currentStep === 1 && (
            <OnboardingStep1Welcome
              farmerName={profile?.full_name}
              onNext={() => setCurrentStep(2)}
            />
          )}

          {/* STEP 2: FARMER PROFILE FORM */}

          {currentStep === 2 && (
            <OnboardingStep2Profile
              initialMobile={profile?.mobile_number}
              initialBarangay={profile?.barangay}
              initialCoords={
                profile?.latitude != null && profile?.longitude != null
                  ? {
                      latitude: profile.latitude,
                      longitude: profile.longitude,
                    }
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

          {/* STEP 3: INTERACTIVE TUTORIAL */}

          {currentStep === 3 && (
            <OnboardingStep3Tutorial
              onBack={() => setCurrentStep(2)}
              onNext={() => setCurrentStep(4)}
            />
          )}

          {/* STEP 4: CELEBRATION AND READINESS */}

          {currentStep === 4 && (
            <OnboardingStep4Ready
              farmerName={profile?.full_name}
              barangay={profile?.barangay}
              crops={profile?.crops}
              onBack={() => setCurrentStep(3)}
              onFinish={handleFinish}
            />
          )}
        </OnboardingLayout>
      </div>
    </>
  );
}
