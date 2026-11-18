
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  getMyProfile,
  isOnboardingComplete,
  nextPathAfterLogin,
  type Profile,
} from "../../lib/services/profile";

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
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      if (!session) {
        setAuthState({ status: "unauthenticated" });
      } else {
        setAuthState({ status: "loading" });
        void checkAccess();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (authState.status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Sinusuri ang iyong account...</p>
      </div>
    );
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

  if (!allowedRoles.includes(profile.role as UserRole)) {
    return <Navigate to={nextPathAfterLogin(profile)} replace />;
  }

  const needsOnboarding =
    profile.role === "farmer" && !isOnboardingComplete(profile);

  // paths where an incomplete farmer is allowed to stay
  // /onboarding  – the new onboarding flow (primary path)
  // /complete-profile – legacy fallback; preserved to avoid breaking
  //                     any existing flows for returning users
  const isAllowedIncompletePath =
    window.location.pathname === "/onboarding" ||
    window.location.pathname === "/complete-profile";

  // redirect incomplete farmer away from any other protected page
  if (needsOnboarding && !isAllowedIncompletePath) {
    return <Navigate to="/onboarding" replace />;
  }

  // redirect a fully onboarded farmer away from new onboarding flow
  if (!needsOnboarding && window.location.pathname === "/onboarding") {
    return <Navigate to="/farmer/dashboard" replace />;
  }

  if (!needsOnboarding && window.location.pathname === "/complete-profile") {
    return <Navigate to="/farmer/dashboard" replace />;
  }

  return <Outlet />;
}
