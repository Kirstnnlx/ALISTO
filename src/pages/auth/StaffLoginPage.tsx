import { useEffect, useRef, useState, type FormEvent } from "react";

import { useLocation, useNavigate } from "react-router-dom";

import { ArrowRight, CheckCircle2, CircleAlert, Loader2 } from "lucide-react";

import { signInWithEmail, signOut } from "../../lib/services/auth";

import {
  getMyProfile,
  isStaffRole,
  nextPathAfterLogin,
} from "../../lib/services/profile";

import StaffAuthShell from "../../components/auth/StaffAuthShell";
import { PasswordInput } from "../../components/auth";

import {
  inputClass,
  labelClass,
  submitClass,
  errorClass,
  successNoticeClass,
  errorNoticeClass,
} from "../../components/auth/StaffAuthStyles";

interface FormErrors {
  email?: string;
  password?: string;
  form?: string;
}

/* =========================================
   STAFF LOGIN PAGE
========================================= */

export default function StaffLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const activatedNotice = Boolean(
    (location.state as { activated?: boolean } | null)?.activated,
  );

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  /* =========================================
     EXISTING SESSION CHECK
  ========================================= */

  useEffect(() => {
    getMyProfile()
      .then((profile) => {
        if (profile && isStaffRole(profile.role) && profile.is_active) {
          navigate(nextPathAfterLogin(profile), {
            replace: true,
          });
        }
      })
      .catch(() => { });
  }, [navigate]);

  /* =========================================
     STAFF AUTHENTICATION
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (loading) return;

    setErrors({});

    const cleanEmail = email.trim().toLowerCase();
    const nextErrors: FormErrors = {};

    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = "Please enter a valid work email address.";
    }

    if (!password) {
      nextErrors.password = "Please enter your password.";
    }

    if (nextErrors.email || nextErrors.password) {
      setErrors(nextErrors);

      (nextErrors.email ? emailRef : passwordRef).current?.focus();

      return;
    }

    setLoading(true);

    try {
      const res = await signInWithEmail(cleanEmail, password);

      if (res.error) {
        setErrors({
          form: "Invalid email or password. Please verify your credentials and try again.",
        });

        passwordRef.current?.focus();

        return;
      }

      const profile = await getMyProfile();

      if (!profile) {
        await signOut();

        setErrors({
          form: "Your staff profile could not be found. Please contact the system administrator.",
        });

        return;
      }

      if (!isStaffRole(profile.role)) {
        await signOut();

        setErrors({
          form: "This portal is restricted to Office and Expert personnel. Farmers must sign in via the Farmer Portal.",
        });

        return;
      }

      if (!profile.is_active) {
        await signOut();

        setErrors({
          form: "Your staff account is inactive or suspended. Please contact your administrator.",
        });

        return;
      }

      navigate(nextPathAfterLogin(profile), {
        replace: true,
      });
    } catch {
      setErrors({
        form: "Unable to sign in right now. Please check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  /* =========================================
     LOGIN INTERFACE
  ========================================= */

  return (
    <StaffAuthShell
      title="Staff Sign In"
      subtitle="Sign in with your assigned Office or Agricultural Expert credentials."
      onSubmit={handleSubmit}
    >
      {/* =====================================
          ACCOUNT ACTIVATION SUCCESS NOTICE
      ===================================== */}

      {activatedNotice && (
        <div role="status" className={`mb-5 ${successNoticeClass}`}>
          <CheckCircle2
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0 text-[#30755D]"
            aria-hidden="true"
          />

          <span>
            Your staff account has been activated. Please sign in with your
            email and new password.
          </span>
        </div>
      )}

      {/* =====================================
          LOGIN FORM FIELDS
      ===================================== */}

      <div className="space-y-4">
        {/* WORK EMAIL */}

        <div>
          <label htmlFor="staff-email" className={labelClass}>
            Work Email
          </label>

          <input
            ref={emailRef}
            id="staff-email"
            type="text"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);

              setErrors((prev) => ({
                ...prev,
                email: undefined,
                form: undefined,
              }));
            }}
            placeholder="name@batangascity.gov.ph"
            aria-invalid={Boolean(errors.email)}
            className={inputClass}
          />

          {errors.email && (
            <p role="alert" className={errorClass}>
              <CircleAlert
                size={14}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />

              {errors.email}
            </p>
          )}
        </div>

        {/* PASSWORD */}

        <div>
          <label htmlFor="staff-password" className={labelClass}>
            Password
          </label>

          <PasswordInput
            variant="staff"
            ref={passwordRef}
            id="staff-password"
            value={password}
            onChange={(val) => {
              setPassword(val);

              setErrors((prev) => ({
                ...prev,
                password: undefined,
                form: undefined,
              }));
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
          />

          {errors.password && (
            <p role="alert" className={errorClass}>
              <CircleAlert
                size={14}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />

              {errors.password}
            </p>
          )}
        </div>
      </div>

      {/* =====================================
          AUTHENTICATION ERROR NOTICE
      ===================================== */}

      {errors.form && (
        <div role="alert" className={`mt-4 ${errorNoticeClass}`}>
          <CircleAlert
            size={17}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />

          <span>{errors.form}</span>
        </div>
      )}

      {/* =====================================
          SIGN-IN BUTTON
      ===================================== */}

      <button
        type="submit"
        disabled={loading}
        className={`mt-6 ${submitClass}`}
        style={{
          fontSize: "13px",
          lineHeight: "20px",
        }}
      >
        {loading ? (
          <>
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />

            <span>Signing in...</span>
          </>
        ) : (
          <>
            <span>Sign In to Portal</span>

            <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
          </>
        )}
      </button>

      {/* =====================================
          DEMO ACCOUNTS BOX
      ===================================== */}

      <div className="mt-5 rounded-2xl border border-alisto-surface-border bg-alisto-bubble-bg p-3.5 text-xs">
        <div className="font-display text-[11px] font-bold uppercase tracking-wider text-alisto-primary">
          Demo Accounts
        </div>

        <div className="mt-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-alisto-surface-border bg-white px-3 py-2">
            <div className="min-w-0 text-[11px] text-alisto-muted">
              <div className="font-semibold text-alisto-primary">Office</div>
              <div className="truncate font-mono">
                seed.office1@alisto.local
              </div>
              <div className="font-mono">SeedPass123!</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail("seed.office1@alisto.local");
                setPassword("SeedPass123!");
                setErrors({});
              }}
              className="shrink-0 rounded-lg border border-alisto-surface-border bg-alisto-surface px-2.5 py-1 text-[11px] font-semibold text-alisto-primary transition hover:border-alisto-primary"
            >
              Fill
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-alisto-surface-border bg-white px-3 py-2">
            <div className="min-w-0 text-[11px] text-alisto-muted">
              <div className="font-semibold text-alisto-primary">
                Field Expert
              </div>
              <div className="truncate font-mono">
                seed.expert1@alisto.local
              </div>
              <div className="font-mono">SeedPass123!</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEmail("seed.expert1@alisto.local");
                setPassword("SeedPass123!");
                setErrors({});
              }}
              className="shrink-0 rounded-lg border border-alisto-surface-border bg-alisto-surface px-2.5 py-1 text-[11px] font-semibold text-alisto-primary transition hover:border-alisto-primary"
            >
              Fill
            </button>
          </div>
        </div>
      </div>
    </StaffAuthShell>
  );
}
