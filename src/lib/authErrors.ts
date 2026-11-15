export type AuthContext = "login" | "register" | "forgot" | "reset";

const isRateLimit = (m: string) =>
  m.includes("rate limit") || m.includes("too many") || m.includes("seconds");

/**
  true when Supabase says the email/password pair is wrong. pages use this to 
  mark both fields red, since Supabase intentionally doesn't say which one.
 */
export const isInvalidCredentials = (msg: string) =>
  msg.toLowerCase().includes("invalid login");

export type RegisterErrorField = "email" | "password" | "form";

export function registerErrorField(msg: string): RegisterErrorField {
  const m = msg.toLowerCase();

  if (m.includes("already registered")) return "email";
  if (isRateLimit(m)) return "form";
  if (m.includes("password")) return "password";
  return "form";
}

export function authErrors(msg: string, context: AuthContext): string {
  const m = msg.toLowerCase();

  switch (context) {
    case "login":
      if (isInvalidCredentials(msg)) {
        return "Mali ang email o password.";
      }

      if (m.includes("not confirmed")) {
        return "Kumpirmahin muna ang iyong email bago mag-log in.";
      }

      if (isRateLimit(m)) {
        return "Masyadong maraming pagsubok. Maghintay sandali.";
      }

      if (m.includes("network") || m.includes("fetch")) {
        return "Walang koneksyon. Tingnan ang iyong internet at subukan muli.";
      }

      return "Hindi makapag-log in. Subukan muli.";

    case "register":
      if (m.includes("already registered")) {
        return "May account na ang email na ito. Subukang mag-log in.";
      }

      if (m.includes("database error")) {
        return "Hindi nagawa ang account. Subukan muli.";
      }

      if (msg.startsWith("Invalid mobile")) {
        return "Hindi tamang numero ng cellphone. Gamitin ang 09XX XXX XXXX.";
      }

      if (isRateLimit(m)) {
        return "Masyadong maraming pagsubok. Maghintay sandali.";
      }

      if (m.includes("password")) {
        return "Masyadong mahina ang password. Gumamit ng hindi bababa sa 8 character.";
      }

      if (m.includes("network") || m.includes("fetch")) {
        return "Walang koneksyon. Tingnan ang iyong internet at subukan muli.";
      }

      return "May naganap na error. Subukan muli.";

    case "forgot":
      if (isRateLimit(m)) {
        return "Maghintay sandali bago humiling ulit.";
      }

      return "Hindi naipadala ang email. Subukan muli.";

    case "reset":
      if (m.includes("different")) {
        return "Dapat iba ang bagong password sa dati.";
      }

      if (m.includes("weak") || m.includes("at least")) {
        return "Masyadong mahina ang password.";
      }

      if (m.includes("session")) {
        return "Nag-expire na ang link. Humiling ng bago.";
      }

      return "Hindi napalitan ang password. Subukan muli.";
  }
}