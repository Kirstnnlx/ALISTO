
import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { Sprout } from "lucide-react";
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

  // temporary
  // think of a better design for this one
  if (authState.status === "loading") {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-alisto-bg text-[#302D29]">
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
        <div className="relative z-10 flex flex-col items-center gap-4 text-center">
          <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-2xl bg-alisto-primary text-[#F4F2EA] shadow-xl">
            <Sprout size={36} strokeWidth={2} />
          </div>
          <div>
            <p className="font-display text-xl font-bold tracking-tight text-alisto-primary">
              ALIS&apos;TO
            </p>
            <p className="mt-1 text-xs font-semibold text-alisto-earth">
              Sandali lang, inihahanda na ang lahat...
            </p>
          </div>
        </div>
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
