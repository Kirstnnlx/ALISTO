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
  is_active?: boolean;
};

export function isProfileComplete(
  p: { mobile_number: string | null; barangay: string | null } | null
) {
  return !!p?.mobile_number && !!p?.barangay;
}

// returns true only when the farmer has filled in their profile data and
// has completed all four onboarding steps (flag set at the end of step 4)
export function isOnboardingComplete(p: Profile | null): boolean {
  return !!p && isProfileComplete(p) && p.onboarding_completed;
}

export async function getMyProfile(): Promise<Profile | null> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  return (data as Profile) ?? null;
}

// saves full farmer profile data during onboarding step 2
export async function saveOnboardingProfile(input: {
  mobile: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  crops: string[];
}) {
  const mobile = normalizeMobile(input.mobile);

  if (!/^09\d{9}$/.test(mobile)) {
    return { error: "Hindi tamang numero ng cellphone. Gamitin ang format na 09XX XXX XXXX." };
  }

  if (!input.barangay) {
    return { error: "Pumili ng barangay." };
  }

  if (input.latitude == null || input.longitude == null) {
    return { error: "Kailangan ilagay ang lokasyon ng sakahan (gamit ang GPS o i-pin sa mapa)." };
  }

  if (!input.crops || input.crops.length === 0) {
    return { error: "Pumili ng kahit isang uri ng pananim na iyong itinatanim." };
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Hindi ka naka-log in." };
  }

  const update = {
    mobile_number: mobile,
    barangay: input.barangay,
    latitude: input.latitude,
    longitude: input.longitude,
    crops: input.crops,
  };

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) {
    if (error.code === "23505") {
      return { error: "Gamit na ng ibang account ang numerong ito." };
    }
    return { error: "Hindi na-save ang impormasyon sa sakahan. Subukan muli." };
  }

  return { error: null };
}

// mark onboarding as completed for current farmer
export async function completeOnboarding(): Promise<{ error: string | null }> {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Hindi ka naka-log in." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", user.id);

  if (error) {
    return { error: "Hindi nakumpleto ang onboarding. Subukan muli." };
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
