import { supabase } from '../supabase'

export type SignUpInput = {
  fullName: string;
  mobile: string;
  email: string;
  password: string;
  barangay: string;
  latitude?: number | null;
  longitude?: number | null;
};

// "0917 123 4567" or "+63 917 123 4567" -> "09171234567"
export function normalizeMobile(input: string) {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("63") && digits.length === 12) return "0" + digits.slice(2);
  return digits;
}

// registeration/sign up for farmers
export async function signUpFarmer(userData: SignUpInput) {
  const mobile = normalizeMobile(userData.mobile);
  if (!/^09\d{9}$/.test(mobile)) {
    return { data: null, error: "Invalid mobile number. Use 09XX XXX XXXX." };
  }

  const { data, error } = await supabase.auth.signUp({
    email: userData.email,
    password: userData.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      // read by the handle_new_user() trigger to build the profile row
      data: {
        full_name: userData.fullName,
        mobile_number: mobile,
        barangay: userData.barangay,
        latitude: userData.latitude ?? null,
        longitude: userData.longitude ?? null,
      },
    },
  });
  return { data, error: error?.message ?? null };
}

// plain sign in with email and password
export async function signInWithEmail(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { data, error: error?.message ?? null };
}

// oauth or sign in with google
export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth/callback` },
  });
  return { error: error?.message ?? null };
}

export async function signOut() {
  await supabase.auth.signOut();
}

// sends the "reset your password" email.
// the link brings the user to /reset-password
export async function requestPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
     redirectTo: `${window.location.origin}/reset-password`,
  });
  return { error: error?.message ?? null };
}

// temporary recovery session
// update password in /reset-password
export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword});
  return { error: error?.message ?? null };
}