import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert } from "lucide-react";
import { signUpFarmer, signInWithGoogle } from "../../lib/services/auth";
import { authErrors, registerErrorField } from "../../lib/authErrors";
import { validateRegister } from "../../lib/validation/authValidation";

import {
  AuthLayout,
  GoogleButton,
  Divider,
  PasswordInput,
  PasswordStrength,
} from "../../components/auth";

import {
  inputClass,
  labelClass,
  submitClass,
  errorClass,
  infoClass,
} from "../../components/auth/AuthStyles";

const GOOGLE_ERROR = "Hindi makapag-sign in gamit ang Google. Subukan muli.";
const CONFIRM_EMAIL_INFO = "Naipadala na ang email. Tingnan ang iyong inbox para kumpirmahin ang account.";

type FieldKey = "fullName" | "email" | "password" | "consent";

const FIELD_ORDER: FieldKey[] = ["fullName", "email", "password", "consent"];

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  consent?: string;
  form?: string;
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [info, setInfo] = useState("");

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const fieldRefs = {
    fullName: fullNameRef,
    email: emailRef,
    password: passwordRef,
    consent: consentRef,
  };

  function clearErrors(...keys: (keyof FormErrors)[]) {
    setErrors((prev) => {
      if (!keys.some((k) => prev[k])) return prev;
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  }

  function handleFullNameChange(value: string) {
    setFullName(value);
    clearErrors("fullName");
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    clearErrors("email");
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    clearErrors("password");
  }

  function handleConsentChange(checked: boolean) {
    setConsent(checked);
    clearErrors("consent");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setErrors({});
    setInfo("");

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();

    const invalid = validateRegister({
      fullName: cleanName,
      email: cleanEmail,
      password,
      consent,
    });
    const firstInvalid = FIELD_ORDER.find((key) => invalid[key]);

    if (firstInvalid) {
      setErrors(invalid);
      fieldRefs[firstInvalid].current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await signUpFarmer({
        fullName: cleanName,
        email: cleanEmail,
        password,
      });

      if (res.error) {
        console.error(res.error);

        const field = registerErrorField(res.error);
        const next: FormErrors = {};
        next[field] = authErrors(res.error, "register");
        setErrors(next);
        if (field !== "form") fieldRefs[field].current?.focus();
        return;
      }

      // "Confirm email" OFF: a session exists and the route guards send the
      // farmer to /onboarding. "Confirm email" ON: they open the email link first.
      if (res.data?.session) navigate("/onboarding", { replace: true });
      else setInfo(CONFIRM_EMAIL_INFO);
    } catch (err) {
      console.error(err);
      setErrors({ form: authErrors(String(err), "register") });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    if (loading) return;
    setErrors({});
    setInfo("");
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
      title="Gumawa ng Account"
      subtitle="Pangalan, email, at password lang muna. Ang detalye ng iyong sakahan ay sa susunod na hakbang."
      onSubmit={handleSubmit}
      footer={
        <>
          May account ka na?{" "}
          <Link
            to="/login"
            className="font-semibold text-alisto-primary hover:underline"
          >
            Mag-log In
          </Link>
        </>
      }
    >
      <GoogleButton label="Magpatuloy gamit ang Google" onClick={handleGoogle} />
      <Divider text="O GAMITIN ANG IYONG EMAIL" />

      <div className="space-y-5">
        <div>
          <label htmlFor="fullName" className={labelClass}>
            Buong Pangalan
          </label>
          <input
            ref={fullNameRef}
            id="fullName"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => handleFullNameChange(e.target.value)}
            placeholder="Ilagay ang iyong buong pangalan"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={errors.fullName ? "fullName-error" : undefined}
            className={inputClass}
          />
          {errors.fullName && (
            <p id="fullName-error" role="alert" className={errorClass}>
              <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
              {errors.fullName}
            </p>
          )}
        </div>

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

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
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
              <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
              {errors.password}
            </p>
          )}
          <PasswordStrength password={password} />
        </div>
      </div>

      <div className="mt-6">
        <label className="flex items-start gap-3 text-sm leading-relaxed text-alisto-muted">
          <input
            ref={consentRef}
            type="checkbox"
            checked={consent}
            onChange={(e) => handleConsentChange(e.target.checked)}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? "consent-error" : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 accent-alisto-primary"
          />
          <span>
            Sumasang-ayon ako sa{" "}
            <Link to="/privacy" className="font-semibold text-alisto-primary underline">
              Privacy Notice
            </Link>{" "}
            ng ALIS’TO.
          </span>
        </label>
        {errors.consent && (
          <p id="consent-error" role="alert" className={errorClass}>
            <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
            {errors.consent}
          </p>
        )}
      </div>

      {errors.form && (
        <p role="alert" className={`mt-5 ${errorClass}`}>
          <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
          {errors.form}
        </p>
      )}
      {info && (
        <p role="status" className={`mt-5 ${infoClass}`}>
          {info}
        </p>
      )}

      <button type="submit" disabled={loading} className={`mt-6 ${submitClass}`}>
        {loading ? "Ginagawa ang account..." : "Magpatuloy"}
        {!loading && <ArrowRight className="h-5 w-5" aria-hidden="true" />}
      </button>
    </AuthLayout>
  );
}