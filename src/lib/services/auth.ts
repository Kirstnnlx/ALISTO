import { supabase } from '../supabase'

export type SignUpInput = { fullName: string; email: string; password: string };

// "0917 123 4567" or "+63 917 123 4567" -> "09171234567"
export function normalizeMobile(input: string) {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("63") && digits.length === 12) return "0" + digits.slice(2);
  return digits;
}

// registeration/sign up for farmers
export async function signUpFarmer(v: SignUpInput) {
  const { data, error } = await supabase.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback`,
      data: { full_name: v.fullName }, // read by the handle_new_user() trigger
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
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  return { error: error?.message ?? null };
}