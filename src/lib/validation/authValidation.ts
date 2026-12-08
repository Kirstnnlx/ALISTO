// client-side validation rules, shared by Login, Register and Reset Password

export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export const MIN_NAME_LENGTH = 2;
export const MAX_NAME_LENGTH = 100;

export interface FieldErrors {
  email?: string;
  password?: string;
}

export interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  consent?: string;
}

export interface ResetErrors {
  password?: string;
  confirm?: string;
}

// ---------- single-field rules ---------- 

export function validateEmail(email: string): string | undefined {
  if (!email) return "Ilagay ang iyong email.";
  if (!EMAIL_PATTERN.test(email)) {
    return "Hindi tama ang format ng email. Halimbawa: juan@email.com";
  }
  return undefined;
}

export function validatePasswordForLogin(password: string): string | undefined {
  if (!password) return "Ilagay ang iyong password.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Hindi bababa sa ${MIN_PASSWORD_LENGTH} character ang password.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Hindi lalampas sa ${MAX_PASSWORD_LENGTH} character ang password.`;
  }
  return undefined;
}

export function validateNewPassword(password: string): string | undefined {
  if (!password) return "Gumawa ng password.";
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Gumamit ng hindi bababa sa ${MIN_PASSWORD_LENGTH} character.`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Hindi lalampas sa ${MAX_PASSWORD_LENGTH} character ang password.`;
  }
  return undefined;
}

export function validateConfirmPassword(
  password: string,
  confirm: string
): string | undefined {
  if (!confirm) return "Ulitin ang iyong bagong password.";
  if (password !== confirm) return "Hindi magkapareho ang dalawang password.";
  return undefined;
}

export function validateFullName(name: string): string | undefined {
  if (!name) return "Ilagay ang iyong buong pangalan.";
  if (name.length < MIN_NAME_LENGTH) return "Masyadong maikli ang pangalan.";
  if (name.length > MAX_NAME_LENGTH) {
    return `Hindi lalampas sa ${MAX_NAME_LENGTH} character ang pangalan.`;
  }
  return undefined;
}

export function validateConsent(consent: boolean): string | undefined {
  return consent ? undefined : "Kailangan mong sumang-ayon sa Privacy Notice.";
}

// ---------- whole-form rules ---------- 

export function validateLogin(email: string, password: string): FieldErrors {
  return {
    email: validateEmail(email),
    password: validatePasswordForLogin(password),
  };
}

export function validateRegister(input: {
  fullName: string;
  email: string;
  password: string;
  consent: boolean;
}): RegisterErrors {
  return {
    fullName: validateFullName(input.fullName),
    email: validateEmail(input.email),
    password: validateNewPassword(input.password),
    consent: validateConsent(input.consent),
  };
}

export function validateReset(input: {
  password: string;
  confirm: string;
}): ResetErrors {
  return {
    password: validateNewPassword(input.password),
    confirm: validateConfirmPassword(input.password, input.confirm),
  };
}