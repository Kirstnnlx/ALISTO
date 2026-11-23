
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getMyProfile,
  isOnboardingComplete,
  nextPathAfterLogin,
  type Profile,
} from "../../lib/services/profile";
import AuthLoadingScreen from "./AuthLoadingScreen";

type UserRole = "farmer" | "office" | "expert";

type ProtectedRouteProps = {
  allowedRoles: UserRole[];
};

type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "error" }
  | { status: "authenticated"; profile: Profile };

export default function ProtectedRoute({
  allowedRoles,
}: ProtectedRouteProps) {
  const [authState, setAuthState] = useState<AuthState>({
    status: "loading",
  });

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      try {
        const {
          data: { user },
          error,
        } = await supabase.auth.getUser();

        if (!active) return;

        if (error || !user) {
          setAuthState({ status: "unauthenticated" });
          return;
        }

        const profile = await getMyProfile();

        if (!active) return;

        if (!profile) {
          setAuthState({ status: "error" });
          return;
        }

        setAuthState({
          status: "authenticated",
          profile,
        });
      } catch {
        if (active) {
          setAuthState({ status: "error" });
        }
      }
    }

    void checkAccess();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;

      if (event === "SIGNED_OUT" || !session) {
        setAuthState({ status: "unauthenticated" });
      } else if (event === "SIGNED_IN") {
        // only run full verification on initial sign-in, not on routine tab-switching or TOKEN_REFRESHED
        void checkAccess();
      } else if (event === "USER_UPDATED") {
        // silently refresh profile in the background without resetting the page to "loading"
        void getMyProfile().then((refreshedProfile) => {
          if (active && refreshedProfile) {
            setAuthState({ status: "authenticated", profile: refreshedProfile });
          }
        });
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (authState.status === "loading") {
    return <AuthLoadingScreen />;
  }

  if (authState.status === "unauthenticated") {
    return <Navigate to="/login" replace />;
  }

  if (authState.status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <p role="alert">
          Hindi makuha ang iyong profile. Subukang i-refresh ang pahina.
        </p>
      </div>
    );
  }

  const profile = authState.profile;

  // if the account has been deactivated, prevent access and allow signing out
  if (profile.is_active === false) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FFF8EC] p-6 text-center">
        <div className="max-w-md rounded-[16px] border border-[#C9B9A3] bg-white p-6 shadow-lg">
          <h2 className="text-lg font-bold text-[#493D50]">
            Hindi Aktibo ang Account
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#795D44]">
            Ang iyong account ay kasalukuyang hindi aktibo. Mangyaring
            makipag-ugnayan sa tagapamahala o Tanggapan ng Pagsasaka para
            sa karagdagang impormasyon.
          </p>
          <button
            type="button"
            onClick={async () => {
              await supabase.auth.signOut();
              window.location.href = "/login";
            }}
            className="mt-5 rounded-full bg-[#65851D] px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#587717]"
          >
            Bumalik sa Login
          </button>
        </div>
      </div>
    );
  }

  if (!allowedRoles.includes(profile.role as UserRole)) {
    return <Navigate to={nextPathAfterLogin(profile)} replace />;
  }

  const needsOnboarding =
    profile.role === "farmer" && !isOnboardingComplete(profile);

  const isOnOnboarding = window.location.pathname === "/onboarding";

  // redirect incomplete farmer away from dashboard or other protected pages to /onboarding
  if (needsOnboarding && !isOnOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  // redirect a fully onboarded farmer away from /onboarding to /farmer/dashboard
  if (!needsOnboarding && isOnOnboarding) {
    return <Navigate to="/farmer/dashboard" replace />;
  }

  return <Outlet context={{ profile }} />;
}
