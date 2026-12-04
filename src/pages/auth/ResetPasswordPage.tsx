import { useEffect, useRef, useState, type FormEvent } from "react";

import { Link, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  ArrowLeft,
  CircleAlert,
  LockKeyhole,
  Link2Off,
  Loader2,
  CheckCircle2,
} from "lucide-react";

import { supabase } from "../../lib/supabase";

import { updatePassword } from "../../lib/services/auth";

import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";

import { authErrors, resetErrorTarget } from "../../lib/authErrors";

import { validateReset } from "../../lib/validation/authValidation";

import {
  AuthLayout,
  PasswordInput,
  PasswordStrength,
} from "../../components/auth";

import { labelClass, errorClass } from "../../components/auth/AuthStyles";

import "../../components/auth/FarmerLogin.css";

/* =========================================
   PASSWORD RESET TYPES
========================================= */

type Status = "checking" | "ready" | "invalid";

type FieldKey = "password" | "confirm";

const FIELD_ORDER: FieldKey[] = ["password", "confirm"];

interface FormErrors {
  password?: string;
  confirm?: string;
  form?: string;
}

/* =========================================
   PASSWORD RESET SETTINGS
========================================= */

const REDIRECT_DELAY_MS = 1500;

const LINK_CHECK_TIMEOUT_MS = 6000;

/* =========================================
   RESET LINK VALIDATION
========================================= */

function linkHasError(): boolean {
  const params = new URLSearchParams(
    window.location.hash.slice(1) || window.location.search,
  );

  return Boolean(params.get("error") || params.get("error_code"));
}

/* =========================================
   POST-RESET DESTINATION
========================================= */

async function getDestination(): Promise<string> {
  try {
    const profile = await getMyProfile();

    return profile ? nextPathAfterLogin(profile) : "/login";
  } catch (err) {
    console.error(err);

    return "/login";
  }
}

/* =========================================
   RESET PASSWORD PAGE
========================================= */

export default function ResetPasswordPage() {
  const navigate = useNavigate();

  /* =======================================
     FORM STATE
  ======================================= */

  const [status, setStatus] = useState<Status>(() =>
    linkHasError() ? "invalid" : "checking",
  );

  const [password, setPassword] = useState("");

  const [confirm, setConfirm] = useState("");

  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});

  const [done, setDone] = useState(false);

  /* =======================================
     FORM REFERENCES
  ======================================= */

  const passwordRef = useRef<HTMLInputElement>(null);

  const confirmRef = useRef<HTMLInputElement>(null);

  const fieldRefs = {
    password: passwordRef,
    confirm: confirmRef,
  };

  const redirectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  /* =========================================
     CHECK PASSWORD RECOVERY SESSION
  ========================================= */

  useEffect(() => {
    if (linkHasError()) return;

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setStatus("ready");
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setStatus("ready");
      }
    });

    const timeout = setTimeout(
      () => setStatus((s) => (s === "checking" ? "invalid" : s)),
      LINK_CHECK_TIMEOUT_MS,
    );

    return () => {
      sub.subscription.unsubscribe();

      clearTimeout(timeout);
    };
  }, []);

  /* CLEAN UP REDIRECT TIMER */

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  /* =========================================
     CLEAR FIELD ERRORS
  ========================================= */

  function clearErrors(...keys: (keyof FormErrors)[]) {
    setErrors((prev) => {
      if (!keys.some((k) => prev[k])) {
        return prev;
      }

      const next = { ...prev };

      keys.forEach((k) => delete next[k]);

      return next;
    });
  }

  /* =========================================
     FIELD CHANGE HANDLERS
  ========================================= */

  function handlePasswordChange(value: string) {
    setPassword(value);

    clearErrors("password", "confirm");
  }

  function handleConfirmChange(value: string) {
    setConfirm(value);

    clearErrors("confirm");
  }

  /* =========================================
     UPDATE PASSWORD
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (loading || done) return;

    setErrors({});

    const invalid = validateReset({
      password,
      confirm,
    });

    const firstInvalid = FIELD_ORDER.find((key) => invalid[key]);

    if (firstInvalid) {
      setErrors(invalid);

      fieldRefs[firstInvalid].current?.focus();

      return;
    }

    setLoading(true);

    try {
      const res = await updatePassword(password);

      if (res.error) {
        console.error(res.error);

        const target = resetErrorTarget(res.error);

        /*
          The recovery session may expire
          while the form is open.
        */

        if (target === "expired") {
          setStatus("invalid");

          return;
        }

        const next: FormErrors = {};

        next[target] = authErrors(res.error, "reset");

        setErrors(next);

        if (target === "password") {
          passwordRef.current?.focus();
        }

        return;
      }

      const destination = await getDestination();

      setDone(true);

      redirectTimer.current = setTimeout(
        () =>
          navigate(destination, {
            replace: true,
          }),
        REDIRECT_DELAY_MS,
      );
    } catch (err) {
      console.error(err);

      setErrors({
        form: authErrors(String(err), "reset"),
      });
    } finally {
      setLoading(false);
    }
  }

  /* =========================================
     CHECKING RECOVERY LINK

     Uses the same authentication layout
     instead of a plain white loading page.
  ========================================= */

  if (status === "checking") {
    return (
      <AuthLayout
        variant="reset-password"
        title="Sinusuri ang Link"
        subtitle="Tinitingnan namin kung maaari mo pang gamitin ang link."
        headingIcon={
          <LockKeyhole size={32} strokeWidth={1.7} aria-hidden="true" />
        }
        onSubmit={(e) => e.preventDefault()}
      >
        <div role="status" className="farmer-auth-loading">
          <Loader2
            size={19}
            strokeWidth={1.8}
            className="animate-spin"
            aria-hidden="true"
          />

          <span>Sinusuri ang iyong link...</span>
        </div>
      </AuthLayout>
    );
  }

  /* =========================================
     INVALID OR EXPIRED RECOVERY LINK
  ========================================= */

  if (status === "invalid") {
    return (
      <AuthLayout
        variant="reset-password"
        title="Hindi na Magagamit ang Link"
        subtitle="Nag-expire na o nagamit na ang link na ito. Kumuha ng bagong link para magpalit ng password."
        headingIcon={
          <Link2Off
            size={32}
            strokeWidth={1.7}
            className="text-alisto-terracotta-dark"
            aria-hidden="true"
          />
        }
        onSubmit={(e) => e.preventDefault()}
        footer={
          <Link to="/login" className="farmer-auth-back-link">
            <ArrowLeft size={14} strokeWidth={1.8} aria-hidden="true" />
            Bumalik sa pag-log in
          </Link>
        }
      >
        <Link to="/forgot-password" className="farmer-login-submit">
          Kumuha ng Bagong Link
          <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
        </Link>
      </AuthLayout>
    );
  }

  /* =========================================
     RESET PASSWORD INTERFACE
  ========================================= */

  return (
    <AuthLayout
      variant="reset-password"
      title="Magpalit ng Password"
      subtitle="Maglagay ng bagong password para sa iyong account."
      headingIcon={
        <LockKeyhole size={32} strokeWidth={1.7} aria-hidden="true" />
      }
      onSubmit={handleSubmit}
    >
      {/* =====================================
          PASSWORD FIELDS
      ===================================== */}

      <div className="space-y-3">
        {/* NEW PASSWORD */}

        <div>
          <label htmlFor="password" className={labelClass}>
            Bagong Password
          </label>

          <PasswordInput
            ref={passwordRef}
            id="password"
            value={password}
            onChange={handlePasswordChange}
            placeholder="Hindi bababa sa 8 character"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
          />

          {errors.password && (
            <p id="password-error" role="alert" className={errorClass}>
              <CircleAlert
                size={14}
                className="mt-px shrink-0"
                aria-hidden="true"
              />

              {errors.password}
            </p>
          )}

          {/* PASSWORD STRENGTH INDICATOR */}

          <PasswordStrength password={password} />
        </div>

        {/* CONFIRM NEW PASSWORD */}

        <div>
          <label htmlFor="confirm" className={labelClass}>
            Ulitin ang Password
          </label>

          <PasswordInput
            ref={confirmRef}
            id="confirm"
            value={confirm}
            onChange={handleConfirmChange}
            placeholder="Ilagay muli ang password"
            autoComplete="new-password"
            aria-invalid={Boolean(errors.confirm)}
            aria-describedby={errors.confirm ? "confirm-error" : undefined}
          />

          {errors.confirm && (
            <p id="confirm-error" role="alert" className={errorClass}>
              <CircleAlert
                size={14}
                className="mt-px shrink-0"
                aria-hidden="true"
              />

              {errors.confirm}
            </p>
          )}
        </div>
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
          SUCCESSFUL PASSWORD RESET
      ===================================== */}

      {done && (
        <div role="status" className="farmer-auth-info">
          <CheckCircle2
            size={18}
            strokeWidth={1.8}
            className="mt-px shrink-0"
            aria-hidden="true"
          />

          <span>Napalitan na ang password. Ipinapasok ka na...</span>
        </div>
      )}

      {/* =====================================
          SAVE NEW PASSWORD
      ===================================== */}

      <button
        type="submit"
        disabled={loading || done}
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

        {done && (
          <CheckCircle2 size={16} strokeWidth={1.8} aria-hidden="true" />
        )}

        {loading
          ? "Sine-save..."
          : done
            ? "Napalitan na ang Password"
            : "Palitan ang Password"}

        {!loading && !done && (
          <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>
    </AuthLayout>
  );
}
