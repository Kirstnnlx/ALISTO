import { supabase } from "../supabase";
import { normalizeMobile } from "./auth";

export type Profile = {
  id: string;
  full_name: string;
  mobile_number: string | null;
  barangay: string | null;
  latitude: number | null;
  longitude: number | null;
  role: string;
  crops: string[];
  onboarding_completed: boolean;
};

export function isProfileComplete(
  p: { mobile_number: string | null; barangay: string | null } | null
) {
  return !!p?.mobile_number && !!p?.barangay;
}

// returns TRUE only when the farmer has filled in their profile data and
// has completed all four onboarding steps (flag set at the end of Step 4)
export function isOnboardingComplete(p: Profile | null): boolean {
  return !!p && isProfileComplete(p) && p.onboarding_completed;
}

export async function getMyProfile(): Promise<Profile | null> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  return (data as Profile) ?? null;
}

export async function completeProfile(input: {
  mobile: string;
  barangay: string;
  latitude?: number | null;
  longitude?: number | null;
}) {
  const mobile = normalizeMobile(input.mobile);

  if (!/^09\d{9}$/.test(mobile)) {
    return { error: "Hindi tamang numero ng cellphone. Gamitin ang 09XX XXX XXXX." };
  }

  if (!input.barangay) {
    return { error: "Pumili ng barangay." };
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Hindi ka naka-log in." };
  }

  const update: Record<string, unknown> = { mobile_number: mobile, barangay: input.barangay };

  if (input.latitude != null && input.longitude != null) {
    update.latitude = input.latitude;
    update.longitude = input.longitude;
  }

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) {
    // 23505 = unique violation (mobile number already used)
    if (error.code === "23505") {
      return { error: "Gamit na ng ibang account ang numerong ito." };
    }
    return { error: "Hindi na-save ang impormasyon. Subukan muli." };
  }
  return { error: null };
}

// where to go after registration/login
export function nextPathAfterLogin(p: Profile | null) {
  if (!p) {
    return "/login";
  }

  switch (p.role) {
    case "farmer":
      // farmer must complete the full onboarding flow before reaching the dashboard.
      return isOnboardingComplete(p)
        ? "/farmer/dashboard"
        : "/onboarding";

    case "office":
      return "/office/dashboard";

    case "expert":
      return "/expert/dashboard";

    default:
      return "/login";
  }
}
