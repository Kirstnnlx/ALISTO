export const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 72;

export interface FieldErrors {
  email?: string;
  password?: string;
}

export function validateEmail(email: string): string | undefined {
  if (!email) return "Ilagay ang iyong email.";
  if (!EMAIL_PATTERN.test(email)) return "Hindi tama ang format ng email. Halimbawa: juan@email.com";
}

export function validatePasswordForLogin(password: string): string | undefined {
  if (!password) return "Ilagay ang iyong password.";
}

export function validateLogin(email: string, password: string): FieldErrors {
  return { email: validateEmail(email), password: validatePasswordForLogin(password) };
}