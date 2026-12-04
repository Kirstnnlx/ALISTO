import { useEffect, useRef, useState, type FormEvent } from "react";

import { Link } from "react-router-dom";

import {
  ArrowRight,
  ArrowLeft,
  CircleAlert,
  KeyRound,
  MailCheck,
  Loader2,
} from "lucide-react";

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
  errorClass,
} from "../../components/auth/AuthStyles";

import "../../components/auth/FarmerLogin.css";

/* =========================================
   PASSWORD RECOVERY SETTINGS
========================================= */

const RESEND_COOLDOWN_SECONDS = 60;

interface FormErrors {
  email?: string;
  form?: string;
}

/* =========================================
   FORGOT PASSWORD PAGE
========================================= */

export default function ForgotPasswordPage() {
  /* FORM STATE */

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

  /* =========================================
     RESEND COOLDOWN TIMER
  ========================================= */

  useEffect(() => {
    if (cooldown <= 0) return;

    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);

    return () => clearTimeout(id);
  }, [cooldown]);

  function startCooldown(address: string, seconds = RESEND_COOLDOWN_SECONDS) {
    setLastSentEmail(address.toLowerCase());

    setCooldown(seconds);
  }

  /* =========================================
     EMAIL FIELD HANDLER
  ========================================= */

  function handleEmailChange(value: string) {
    setEmail(value);

    setSent(false);

    setErrors((prev) =>
      prev.email
        ? {
            ...prev,
            email: undefined,
          }
        : prev,
    );
  }

  /* =========================================
     PASSWORD RESET REQUEST
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (loading || coolingDown) return;

    setErrors({});
    setSent(false);

    const emailError = validateEmail(cleanEmail);

    if (emailError) {
      setErrors({
        email: emailError,
      });

      emailRef.current?.focus();

      return;
    }

    setLoading(true);

    try {
      const res = await requestPasswordReset(cleanEmail);

      if (res.error) {
        console.error(res.error);

        if (isRateLimitError(res.error)) {
          /*
            Only start a countdown if Supabase
            provides a specific retry duration.

            Project-wide quotas may not include
            a retry countdown.
          */

          const wait = getRetryAfterSeconds(res.error);

          if (wait) {
            startCooldown(cleanEmail, wait);
          }
        }

        setErrors({
          form: authErrors(res.error, "forgot"),
        });

        return;
      }

      setSent(true);

      startCooldown(cleanEmail);
    } catch (err) {
      console.error(err);

      setErrors({
        form: authErrors(String(err), "forgot"),
      });
    } finally {
      setLoading(false);
    }
  }

  /* =========================================
     SUBMIT BUTTON LABEL
  ========================================= */

  let buttonLabel = "Ipadala ang Link";

  if (loading) {
    buttonLabel = "Ipinapadala...";
  } else if (coolingDown) {
    buttonLabel = `Ipadala Muli (${cooldown}s)`;
  } else if (sent) {
    buttonLabel = "Ipadala Muli";
  }

  /* =========================================
     FORGOT PASSWORD INTERFACE
  ========================================= */

  return (
    <AuthLayout
      variant="forgot-password"
      title="Nakalimutan ang Password?"
      subtitle="Ilagay ang iyong email at padadalhan ka namin ng link para magpalit ng password."
      headingIcon={<KeyRound size={32} strokeWidth={1.7} aria-hidden="true" />}
      onSubmit={handleSubmit}
      footer={
        <Link to="/login" className="farmer-auth-back-link">
          <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />
          Bumalik sa pag-log in
        </Link>
      }
    >
      {/* =====================================
          EMAIL ADDRESS
      ===================================== */}

      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>

        {/*
          Keep custom email validation while
          retaining the mobile email keyboard.
        */}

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
            <CircleAlert
              size={14}
              className="mt-px shrink-0"
              aria-hidden="true"
            />

            {errors.email}
          </p>
        )}
      </div>

      {/* =====================================
          GENERAL ERROR MESSAGE
      ===================================== */}

      {errors.form && (
        <p role="alert" className={`mt-3 ${errorClass}`}>
          <CircleAlert
            size={14}
            className="mt-px shrink-0"
            aria-hidden="true"
          />

          {errors.form}
        </p>
      )}

      {/* =====================================
          RESET EMAIL CONFIRMATION
      ===================================== */}

      {sent && (
        <div role="status" className="farmer-auth-info">
          <MailCheck
            size={18}
            strokeWidth={1.8}
            className="mt-px shrink-0"
            aria-hidden="true"
          />

          <span>
            Kung may account sa email na ito, nagpadala kami ng link para
            palitan ang password. Tingnan ang iyong inbox, pati ang spam folder.
          </span>
        </div>
      )}

      {/* =====================================
          SEND PASSWORD RESET LINK
      ===================================== */}

      <button
        type="submit"
        disabled={loading || coolingDown}
        className="farmer-login-submit"
      >
        {loading && (
          <Loader2
            size={16}
            strokeWidth={1.8}
            className="animate-spin"
            aria-hidden="true"
          />
        )}

        {buttonLabel}

        {!loading && !coolingDown && (
          <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>
    </AuthLayout>
  );
}
