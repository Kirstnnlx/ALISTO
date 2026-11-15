import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert } from "lucide-react";
import { signInWithEmail, signInWithGoogle } from "../../lib/services/auth";
import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";
import { authErrors, isInvalidCredentials } from "../../lib/authErrors";

import {
  AuthLayout,
  GoogleButton,
  Divider,
  PasswordInput,
} from "../../components/auth";

import {
  inputClass,
  labelClass,
  submitClass,
  errorClass,
} from "../../components/auth/AuthStyles";

/* ---------- validation rules ---------- */
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

const PROFILE_ERROR = "Naka-log in ngunit hindi makuha ang profile. I-refresh ang page.";
const GOOGLE_ERROR = "Hindi makapag-sign in gamit ang Google. Subukan muli.";

interface FormErrors {
  email?: string;
  password?: string;
  credentials?: string;
  form?: string;
}

function validateLogin(
  email: string,
  password: string
): Pick<FormErrors, "email" | "password"> {
  const errors: Pick<FormErrors, "email" | "password"> = {};

  if (!email) {
    errors.email = "Ilagay ang iyong email.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Hindi tama ang format ng email. Halimbawa: juan@email.com";
  }

  if (!password) {
    errors.password = "Ilagay ang iyong password.";
  } else if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Hindi bababa sa ${MIN_PASSWORD_LENGTH} character ang password.`;
  } else if (password.length > MAX_PASSWORD_LENGTH) {
    errors.password = `Hindi lalampas sa ${MAX_PASSWORD_LENGTH} character ang password.`;
  }

  return errors;
}

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // a wrong pair marks both fields, so each field is invalid if it has its own
  // error OR the credentials error is set.
  const emailInvalid = Boolean(errors.email || errors.credentials);
  const passwordInvalid = Boolean(errors.password || errors.credentials);
  const passwordMessage = errors.password ?? errors.credentials;

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        if (p) navigate(nextPathAfterLogin(p), { replace: true });
      })
      .catch(() => {
        // Not logged in or network issue: just show the login form.
      });
  }, [navigate]);

  function clearErrors(...keys: (keyof FormErrors)[]) {
    setErrors((prev) => {
      if (!keys.some((k) => prev[k])) return prev;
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
          setErrors({ credentials: authErrors(res.error, "login") });
          passwordRef.current?.focus();
          passwordRef.current?.select();
        } else {
          setErrors({ form: authErrors(res.error, "login") });
        }
        return;
      }

      signedIn = true;
      const profile = await getMyProfile();

      if (!profile) {
        setErrors({ form: PROFILE_ERROR });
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
      setErrors({ form: GOOGLE_ERROR });
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Mag-log In"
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
      <GoogleButton label="Mag-log in gamit ang Google" onClick={handleGoogle} />

      <Divider text="O GAMITIN ANG IYONG EMAIL" />

      <div className="space-y-4">
        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          {/*
            type="text" + inputMode="email" on purpose: type="email" makes the
            browser run its own validation on submit and show a native bubble,
            which blocks our onSubmit and our styled error. We validate
            ourselves; inputMode keeps the email keyboard on phones.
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
            aria-invalid={emailInvalid}
            aria-describedby={errors.email ? "email-error" : undefined}
            className={inputClass}
          />
          {errors.email && (
            <p id="email-error" role="alert" className={errorClass}>
              <CircleAlert size={15} aria-hidden="true" />
              {errors.email}
            </p>
          )}
        </div>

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
              <CircleAlert size={15} aria-hidden="true" />
              {passwordMessage}
            </p>
          )}
          <div className="mt-2 text-right">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-alisto-primary hover:underline"
            >
              Nakalimutan ang password?
            </Link>
          </div>
        </div>
      </div>

      {errors.form && (
        <p role="alert" className={errorClass}>
          <CircleAlert size={15} aria-hidden="true" />
          {errors.form}
        </p>
      )}

      <button type="submit" disabled={loading} className={`mt-5 ${submitClass}`}>
        {loading ? "Nagla-log in..." : "Mag-log In"}
        {!loading && <ArrowRight size={17} />}
      </button>
    </AuthLayout>
  );
}