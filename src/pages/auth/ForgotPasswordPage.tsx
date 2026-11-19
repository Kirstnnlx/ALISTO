import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CircleAlert } from "lucide-react";
import { AuthLayout } from "../../components/auth";
import { requestPasswordReset } from "../../lib/services/auth";
import {
  authErrors,
  getRetryAfterSeconds,
  isRateLimitError,
} from "../../lib/authErrors";
import { validateEmail } from "../../lib/validation/authValidation";

import {
  inputClass,
  labelClass,
  submitClass,
  errorClass,
  infoClass,
} from "../../components/auth/AuthStyles";

// supabase allows one reset email per address about every 60 seconds.
const RESEND_COOLDOWN_SECONDS = 60;

interface FormErrors {
  email?: string;
  form?: string;
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [sent, setSent] = useState(false);
  const [lastSentEmail, setLastSentEmail] = useState("");
  const [cooldown, setCooldown] = useState(0);

  const emailRef = useRef<HTMLInputElement>(null);

  const cleanEmail = email.trim();
  const coolingDown =
    cooldown > 0 && cleanEmail.toLowerCase() === lastSentEmail;

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  function startCooldown(address: string, seconds = RESEND_COOLDOWN_SECONDS) {
    setLastSentEmail(address.toLowerCase());
    setCooldown(seconds);
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    setSent(false);
    setErrors((prev) => (prev.email ? { ...prev, email: undefined } : prev));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading || coolingDown) return;

    setErrors({});
    setSent(false);

    const emailError = validateEmail(cleanEmail);
    if (emailError) {
      setErrors({ email: emailError });
      emailRef.current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordReset(cleanEmail);

      if (res.error) {
        console.error(res.error);
        if (isRateLimitError(res.error)) {
          // only the per-address limit says how long to wait ("after 56
          // seconds"). a project-wide email quota has no countdown, so don't
          // promise one: the message tells the person to try later
          const wait = getRetryAfterSeconds(res.error);
          if (wait) startCooldown(cleanEmail, wait);
        }
        setErrors({ form: authErrors(res.error, "forgot") });
        return;
      }
      
      setSent(true);
      startCooldown(cleanEmail);
    } catch (err) {
      console.error(err);
      setErrors({ form: authErrors(String(err), "forgot") });
    } finally {
      setLoading(false);
    }
  }

  let buttonLabel = "Ipadala ang Link";
  if (loading) buttonLabel = "Ipinapadala...";
  else if (coolingDown) buttonLabel = `Ipadala Muli (${cooldown}s)`;
  else if (sent) buttonLabel = "Ipadala Muli";

  return (
    <AuthLayout
      title="Nakalimutan ang Password?"
      subtitle="Ilagay ang iyong email at padadalhan ka namin ng link para magpalit ng password."
      onSubmit={handleSubmit}
      footer={
        <>
          Naalala mo na?{" "}
          <Link
            to="/login"
            className="font-semibold text-alisto-primary hover:underline"
          >
            Mag-log In
          </Link>
        </>
      }
    >
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        {/* type="text" + inputMode="email": type="email" would trigger the
            browser's own validation bubble and block our styled error. */}
        <input
          ref={emailRef}
          id="email"
          type="text"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={email}
          onChange={(e) => handleEmailChange(e.target.value)}
          placeholder="halimbawa@email.com"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "email-error" : undefined}
          className={inputClass}
        />
        {errors.email && (
          <p id="email-error" role="alert" className={errorClass}>
            <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
            {errors.email}
          </p>
        )}
      </div>

      {errors.form && (
        <p role="alert" className={`mt-4 ${errorClass}`}>
          <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
          {errors.form}
        </p>
      )}
      {sent && (
        <p role="status" className={`mt-4 ${infoClass}`}>
          Kung may account sa email na ito, nagpadala kami ng link para palitan ang password.
          Tingnan ang iyong inbox, pati ang spam folder.
        </p>
      )}

      <button
        type="submit"
        disabled={loading || coolingDown}
        className={`mt-5 ${submitClass}`}
      >
        {buttonLabel}
        {!loading && !coolingDown && <ArrowRight size={17} />}
      </button>
    </AuthLayout>
  );
}