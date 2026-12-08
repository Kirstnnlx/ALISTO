import { supabase } from "../supabase";
import { normalizeMobile } from "./auth";

export type UserRole = "farmer" | "office" | "expert";

export type Profile = {
  id: string;
  full_name: string;
  mobile_number: string | null;
  barangay: string | null;
  latitude: number | null;
  longitude: number | null;
  role: UserRole;
  crops: string[];
  specialization: string | null;
  onboarding_completed: boolean;
  is_active: boolean;
};

export interface OfficeExpertProfile {
  id: string;
  full_name: string;
  specialization: string | null;
  assigned_barangays: string[];
  is_active: boolean;
}

export interface CurrentOfficerProfile {
  id: string;
  full_name: string;
  role: string;
  specialization: string | null;
}

export function isStaffRole(role: string | undefined | null): role is "office" | "expert" {
  return role === "office" || role === "expert";
}

export function isProfileComplete(
  p: { mobile_number: string | null; barangay: string | null } | null
) {
  return !!p?.mobile_number && !!p?.barangay;
}

export function isOnboardingComplete(p: Profile | null): boolean {
  return !!p && isProfileComplete(p) && p.onboarding_completed;
}

export async function getMyProfile(): Promise<Profile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  return (data as Profile) ?? null;
}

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

  const {
    data: { user },
  } = await supabase.auth.getUser();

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

export async function completeOnboarding(): Promise<{ error: string | null }> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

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

export function nextPathAfterLogin(p: Profile | null) {
  if (!p) {
    return "/login";
  }

  switch (p.role) {
    case "farmer":
      return isOnboardingComplete(p) ? "/farmer/dashboard" : "/onboarding";

    case "office":
      return "/office/dashboard";

    case "expert":
      return "/expert/dashboard";

    default:
      return "/login";
  }
}


// OCVAS Office Portal Queries

export async function getActiveExperts(): Promise<OfficeExpertProfile[]> {
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, specialization, assigned_barangays, is_active")
    .eq("role", "expert")
    .eq("is_active", true)
    .order("full_name", { ascending: true });

  if (error) {
    throw new Error(`Failed to load active field experts: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    ...row,
    assigned_barangays: Array.isArray(row.assigned_barangays)
      ? row.assigned_barangays
      : [],
  }));
}

export async function getCurrentStaffProfile(): Promise<CurrentOfficerProfile | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, role, specialization")
    .eq("id", user.id)
    .single();

  if (error) {
    return {
      id: user.id,
      full_name:
        (user.user_metadata?.full_name as string) ||
        user.email?.split("@")[0] ||
        "OCVAS Officer",
      role: "office",
      specialization: null,
    };
  }

  return data as CurrentOfficerProfile;
}

export async function updateFarmerProfile(input: {
  fullName: string;
  mobileNumber: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  crops: string[];
}): Promise<{ error: string | null }> {
  const fullName = input.fullName.trim().replace(/\s+/g, " ");
  if (fullName.length < 2) {
    return { error: "Ilagay ang iyong buong pangalan." };
  }

  const mobile = normalizeMobile(input.mobileNumber);
  if (!/^09\d{9}$/.test(mobile)) {
    return {
      error:
        "Hindi tamang numero ng cellphone. Gamitin ang format na 09XX XXX XXXX.",
    };
  }

  const barangay = input.barangay.trim();
  if (!barangay) {
    return { error: "Ilagay o piliin ang barangay ng iyong sakahan." };
  }

  if (
    input.latitude == null ||
    input.longitude == null ||
    !Number.isFinite(input.latitude) ||
    !Number.isFinite(input.longitude) ||
    Math.abs(input.latitude) > 90 ||
    Math.abs(input.longitude) > 180
  ) {
    return {
      error:
        "Kailangan ng wastong lokasyon (latitude at longitude) ng iyong sakahan.",
    };
  }

  const cleanedCrops = Array.from(
    new Set(
      (input.crops ?? [])
        .map((c) => c.trim())
        .filter((c) => c.length > 0),
    ),
  );

  if (cleanedCrops.length === 0) {
    return {
      error: "Maglagay ng kahit isang pananim na iyong itinatanim.",
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Hindi ka naka-log in." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      mobile_number: mobile,
      barangay,
      latitude: input.latitude,
      longitude: input.longitude,
      crops: cleanedCrops,
    })
    .eq("id", user.id);

  if (error) {
    if (error.code === "23505") {
      return { error: "Gamit na ng ibang account ang numerong ito." };
    }
    return { error: "Hindi na-save ang iyong profile. Subukan muli." };
  }

  return { error: null };
}