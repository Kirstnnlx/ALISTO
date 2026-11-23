import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getMyProfile,
  isOnboardingComplete,
  nextPathAfterLogin,
  type Profile,
  type UserRole,
} from "../../lib/services/profile";
import AuthLoadingScreen from "./AuthLoadingScreen";

type ProtectedRouteProps = {
  allowedRoles: UserRole[];
};

type AuthState =
  | { status: "loading" }
  | { status: "unauthenticated" }
  | { status: "inactive" }
  | { status: "error" }
  | { status: "authenticated"; profile: Profile };

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const [authState, setAuthState] = useState<AuthState>({ status: "loading" });

  const isStaffRoute =
    allowedRoles.length > 0 && allowedRoles.every((r) => r === "office" || r === "expert");
  const loginFallback = isStaffRoute ? "/staff/login" : "/login";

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

        if (profile.is_active === false) {
          await supabase.auth.signOut();
          if (active) setAuthState({ status: "inactive" });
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
        void checkAccess();
      } else if (event === "USER_UPDATED") {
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

  if (authState.status === "unauthenticated" || authState.status === "inactive") {
    return <Navigate to={loginFallback} replace />;
  }

  if (authState.status === "error") {
    return (
      <div className="flex min-h-screen items-center justify-center p-6">
        <p role="alert">
          {isStaffRoute
            ? "Unable to load your staff profile. Please refresh the page."
            : "Hindi makuha ang iyong profile. Subukang i-refresh ang pahina."}
        </p>
      </div>
    );
  }

  const profile = authState.profile;

  if (!allowedRoles.includes(profile.role)) {
    return <Navigate to={nextPathAfterLogin(profile)} replace />;
  }

  const needsOnboarding = profile.role === "farmer" && !isOnboardingComplete(profile);
  const isOnOnboarding = window.location.pathname === "/onboarding";

  if (needsOnboarding && !isOnOnboarding) {
    return <Navigate to="/onboarding" replace />;
  }

  if (!needsOnboarding && isOnOnboarding) {
    return <Navigate to="/farmer/dashboard" replace />;
  }

  return <Outlet context={{ profile }} />;
}