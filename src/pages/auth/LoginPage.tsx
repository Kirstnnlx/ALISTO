import { useEffect, useRef, useState, type FormEvent } from "react";

import { Link, useNavigate } from "react-router-dom";

import { ArrowRight, CircleAlert } from "lucide-react";

import {
  signInWithEmail,
  signInWithGoogle,
  signOut,
} from "../../lib/services/auth";

import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";

import { authErrors, isInvalidCredentials } from "../../lib/authErrors";

import { validateLogin } from "../../lib/validation/authValidation";

import {
  AuthLayout,
  GoogleButton,
  Divider,
  PasswordInput,
} from "../../components/auth";

import {
  inputClass,
  labelClass,
  errorClass,
} from "../../components/auth/AuthStyles";

import "../../components/auth/FarmerLogin.css";

/* =========================================
   AUTHENTICATION ERROR MESSAGES
========================================= */

const PROFILE_ERROR =
  "Naka-log in ngunit hindi makuha ang profile. I-refresh ang pahina.";

const GOOGLE_ERROR = "Hindi makapag-sign in gamit ang Google. Subukan muli.";

interface FormErrors {
  email?: string;
  password?: string;
  credentials?: string;
  form?: string;
}

/* =========================================
   FARMER LOGIN PAGE
========================================= */

export default function LoginPage() {
  const navigate = useNavigate();

  /* FORM STATE */

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});

  /* FORM REFERENCES */

  const emailRef = useRef<HTMLInputElement>(null);

  const passwordRef = useRef<HTMLInputElement>(null);

  /* FIELD VALIDATION STATES */

  const emailInvalid = Boolean(errors.email || errors.credentials);

  const passwordInvalid = Boolean(errors.password || errors.credentials);

  const passwordMessage = errors.password ?? errors.credentials;

  /* =========================================
     EXISTING AUTHENTICATED SESSION
  ========================================= */

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        if (p) {
          if (p.is_active === false) return;

          navigate(nextPathAfterLogin(p), { replace: true });
        }
      })
      .catch(() => {
        // Not logged in or network issue:
        // display the login form.
      });
  }, [navigate]);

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

  function handleEmailChange(value: string) {
    setEmail(value);

    clearErrors("email", "credentials");
  }

  function handlePasswordChange(value: string) {
    setPassword(value);

    clearErrors("password", "credentials");
  }

  /* =========================================
     EMAIL AND PASSWORD LOGIN
  ========================================= */

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    if (loading) return;

    setErrors({});

    const cleanEmail = email.trim();

    const invalid = validateLogin(cleanEmail, password);

    if (invalid.email || invalid.password) {
      setErrors(invalid);

      (invalid.email ? emailRef : passwordRef).current?.focus();

      return;
    }

    setLoading(true);

    let signedIn = false;

    try {
      const res = await signInWithEmail(cleanEmail, password);

      if (res.error) {
        console.error(res.error);

        if (isInvalidCredentials(res.error)) {
          setErrors({
            credentials: authErrors(res.error, "login"),
          });

          passwordRef.current?.focus();
          passwordRef.current?.select();
        } else {
          setErrors({
            form: authErrors(res.error, "login"),
          });
        }

        return;
      }

      signedIn = true;

      const profile = await getMyProfile();

      if (!profile) {
        setErrors({
          form: PROFILE_ERROR,
        });

        return;
      }

      if (profile.is_active === false) {
        await signOut();

        setErrors({
          form: "Hindi aktibo ang account na ito. Makipag-ugnayan sa tagapamahala o Tanggapan ng Pagsasaka.",
        });

        return;
      }

      navigate(nextPathAfterLogin(profile), { replace: true });
    } catch (err) {
      console.error(err);

      setErrors({
        form: signedIn ? PROFILE_ERROR : authErrors(String(err), "login"),
      });
    } finally {
      setLoading(false);
    }
  }

  /* =========================================
     GOOGLE AUTHENTICATION
  ========================================= */

  async function handleGoogle() {
    if (loading) return;

    setErrors({});
    setLoading(true);

    let failed = false;

    try {
      const r = await signInWithGoogle();

      if (r.error) {
        console.error(r.error);

        failed = true;
      }
    } catch (err) {
      console.error(err);

      failed = true;
    }

    if (failed) {
      setErrors({
        form: GOOGLE_ERROR,
      });

      setLoading(false);
    }
  }

  /* =========================================
     LOGIN INTERFACE
  ========================================= */

  return (
    <AuthLayout
      variant="login"
      title="Mag-log in"
      subtitle="Maligayang pagbabalik sa ALIS'TO."
      onSubmit={handleSubmit}
      footer={
        <>
          Wala ka pang account?{" "}
          <Link
            to="/register"
            className="font-semibold text-alisto-primary hover:underline"
          >
            Gumawa ng Account
          </Link>
        </>
      }
    >
      {/* =====================================
          GOOGLE SIGN-IN
      ===================================== */}

      <div className="farmer-login-google">
        <GoogleButton
          label="Mag-log in gamit ang Google"
          onClick={handleGoogle}
        />
      </div>

      {/* =====================================
          EMAIL SIGN-IN DIVIDER
      ===================================== */}

      <div className="farmer-login-divider">
        <Divider text="O GAMITIN ANG IYONG EMAIL" />
      </div>

      {/* =====================================
          EMAIL & PASSWORD FIELDS
      ===================================== */}

      <div className="space-y-3">
        {/* EMAIL ADDRESS */}

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>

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
            aria-invalid={emailInvalid}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />

          {errors.email && (
            <p id="email-error" role="alert" className={errorClass}>
              <CircleAlert size={14} aria-hidden="true" />

              {errors.email}
            </p>
          )}
        </div>

        {/* PASSWORD */}

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>

          <PasswordInput
            ref={passwordRef}
            id="password"
            value={password}
            onChange={handlePasswordChange}
            placeholder="Ilagay ang iyong password"
            autoComplete="current-password"
            aria-invalid={passwordInvalid}
            aria-describedby={passwordMessage ? "password-error" : undefined}
          />

          {passwordMessage && (
            <p id="password-error" role="alert" className={errorClass}>
              <CircleAlert size={14} aria-hidden="true" />

              {passwordMessage}
            </p>
          )}

          {/* FORGOT PASSWORD */}

          <div className="mt-1.5 text-right">
            <Link
              to="/forgot-password"
              className="text-[11px] font-semibold text-alisto-primary hover:underline"
            >
              Nakalimutan ang password?
            </Link>
          </div>
        </div>
      </div>

      {/* =====================================
          GENERAL AUTHENTICATION ERROR
      ===================================== */}

      {errors.form && (
        <p role="alert" className={errorClass}>
          <CircleAlert size={14} aria-hidden="true" />

          {errors.form}
        </p>
      )}

      {/* =====================================
          PRIMARY LOGIN BUTTON
      ===================================== */}

      <button type="submit" disabled={loading} className="farmer-login-submit">
        {loading ? "Nagla-log in..." : "Mag-log in"}

        {!loading && (
          <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
        )}
      </button>

      {/* =====================================
          DEMO USER BOX
      ===================================== */}

      <div className="mt-4 rounded-2xl border border-[#DFD2BE] bg-[#FFFDF7] p-3.5 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="font-bold text-[#493D50]">
            Demo Account
          </span>
          <button
            type="button"
            onClick={() => {
              setEmail("seed.farmer1@alisto.local");
              setPassword("SeedPass123!");
              setErrors({});
            }}
            className="rounded-lg border border-[#C9B9A3] bg-[#F7F8ED] px-2.5 py-1 text-[11px] font-bold text-[#405D13] transition hover:bg-[#E8EDCE]"
          >
            Gamitin
          </button>
        </div>
        <div className="mt-2 space-y-1 text-[11px] text-[#795D44]">
          <div>
            <span className="font-semibold text-[#493D50]">Email:</span>{" "}
            <span className="font-mono">seed.farmer1@alisto.local</span>
          </div>
          <div>
            <span className="font-semibold text-[#493D50]">Password:</span>{" "}
            <span className="font-mono">SeedPass123!</span>
          </div>
        </div>
      </div>
    </AuthLayout>
  );
}
