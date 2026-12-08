export type AuthContext = "login" | "register" | "forgot" | "reset";

const isRateLimit = (m: string) =>
  m.includes("rate limit") || m.includes("too many") || m.includes("seconds");

const isNetworkError = (m: string) =>
  m.includes("network") || m.includes("fetch");

// true when Supabase says too many requests. takes the raw error message
export const isRateLimitError = (msg: string) => isRateLimit(msg.toLowerCase());

/*
  supabase's built-in mailer has a project-wide hourly cap on emails
  ("email rate limit exceeded"), separate from the per-address 60 s limit.
*/
const isEmailQuota = (m: string) => m.includes("email rate limit");

export function getRetryAfterSeconds(msg: string): number | null {
  const match = /after (\d+) seconds?/i.exec(msg);
  return match ? Number(match[1]) : null;
}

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


/*
  where a reset-password server error belongs:
  - "expired"  the link/session is gone, so show the invalid-link screen
  - "password" the new password was rejected, so show it under that field
  - "form"     anything else
 */
export type ResetErrorTarget = "password" | "expired" | "form";

export function resetErrorTarget(msg: string): ResetErrorTarget {
  const m = msg.toLowerCase();

  if (m.includes("session")) return "expired";
  if (isRateLimit(m)) return "form";
  if (m.includes("password") || m.includes("different") || m.includes("weak")) {
    return "password";
  }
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
        return "Masyadong maraming beses nang sinubukan. Pakihintay muna.";
      }

      if (isNetworkError(m)) {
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
        return "Masyadong maraming beses nang sinubukan. Pakihintay muna.";
      }

      if (m.includes("password")) {
        return "Masyadong mahina ang password. Gumamit ng hindi bababa sa 8 character.";
      }

      if (isNetworkError(m)) {
        return "Walang koneksyon. Tingnan ang iyong internet at subukan muli.";
      }

      return "May naganap na error. Subukan muli.";

    case "forgot":
      if (isEmailQuota(m)) {
        return "Naabot na ang limit ng pagpapadala ng email sa ngayon. Subukan muli mamaya.";
      }

      if (isRateLimit(m)) {
        return "Maghintay sandali bago humiling ulit.";
      }

      if (isNetworkError(m)) {
        return "Walang koneksyon. Tingnan ang iyong internet at subukan muli.";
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

      if (isRateLimit(m)) {
        return "Masyadong maraming beses nang sinubukan. Pakihintay muna.";
      }

      if (isNetworkError(m)) {
        return "Walang koneksyon. Tingnan ang iyong internet at subukan muli.";
      }

      return "Hindi napalitan ang password. Subukan muli.";
  }
}