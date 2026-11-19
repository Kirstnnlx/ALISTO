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
      {/* step 1: welcome screen */}
      {currentStep === 1 && (
        <OnboardingStep1Welcome
          farmerName={profile?.full_name}
          onNext={() => setCurrentStep(2)}
        />
      )}

      {/* step 2: complete farmer profile form */}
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

      {/* step 3: interactive application tutorial */}
      {currentStep === 3 && (
        <OnboardingStep3Tutorial
          onBack={() => setCurrentStep(2)}
          onNext={() => setCurrentStep(4)}
        />
      )}

      {/* step 4: celebration & readiness with maya mascot */}
      {currentStep === 4 && (
        <OnboardingStep4Ready
          farmerName={profile?.full_name}
          barangay={profile?.barangay}
          crops={profile?.crops}
          onBack={() => setCurrentStep(3)}
          onFinish={async () => {
            const res = await completeOnboarding();
            if (res.error) {
              throw new Error(res.error);
            }
            // navigate directly to farmer dashboard
            navigate("/farmer/dashboard", { replace: true });
          }}
        />
      )}
    </OnboardingLayout>
  );
}
