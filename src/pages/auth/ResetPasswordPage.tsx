import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleAlert } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { updatePassword } from "../../lib/services/auth";
import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";
import { authErrors, resetErrorTarget } from "../../lib/authErrors";
import { validateReset } from "../../lib/validation/authValidation";
import { AuthLayout, PasswordInput, PasswordStrength } from "../../components/auth";

import {
  labelClass,
  submitClass,
  errorClass,
  infoClass,
} from "../../components/auth/AuthStyles";

// checking - still checking the reset link
// ready    - link is valid; show the password form
// invalid  - link is expired or invalid
type Status = "checking" | "ready" | "invalid";

type FieldKey = "password" | "confirm";
const FIELD_ORDER: FieldKey[] = ["password", "confirm"];

interface FormErrors {
  password?: string;
  confirm?: string;
  form?: string;
}

const REDIRECT_DELAY_MS = 1500;
const LINK_CHECK_TIMEOUT_MS = 6000;

function linkHasError(): boolean {
  const params = new URLSearchParams(
    window.location.hash.slice(1) || window.location.search
  );
  return Boolean(params.get("error") || params.get("error_code"));
}

async function getDestination(): Promise<string> {
  try {
    const profile = await getMyProfile();
    return profile ? nextPathAfterLogin(profile) : "/login";
  } catch (err) {
    console.error(err);
    return "/login";
  }
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();

  const [status, setStatus] = useState<Status>(() =>
    linkHasError() ? "invalid" : "checking"
  );
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [done, setDone] = useState(false);

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);
  const fieldRefs = { password: passwordRef, confirm: confirmRef };

  const redirectTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  useEffect(() => {
    if (linkHasError()) return;

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setStatus("ready");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setStatus("ready");
    });
    const timeout = setTimeout(
      () => setStatus((s) => (s === "checking" ? "invalid" : s)),
      LINK_CHECK_TIMEOUT_MS
    );

    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, []);

  useEffect(() => () => clearTimeout(redirectTimer.current), []);

  function clearErrors(...keys: (keyof FormErrors)[]) {
    setErrors((prev) => {
      if (!keys.some((k) => prev[k])) return prev;
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    clearErrors("password", "confirm");
  }

  function handleConfirmChange(value: string) {
    setConfirm(value);
    clearErrors("confirm");
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading || done) return;
    setErrors({});

    const invalid = validateReset({ password, confirm });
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

        // no session means the link expired while the form was open
        if (target === "expired") {
          setStatus("invalid");
          return;
        }

        const next: FormErrors = {};
        next[target] = authErrors(res.error, "reset");
        setErrors(next);
        if (target === "password") passwordRef.current?.focus();
        return;
      }

      const destination = await getDestination();
      setDone(true);
      redirectTimer.current = setTimeout(
        () => navigate(destination, { replace: true }),
        REDIRECT_DELAY_MS
      );
    } catch (err) {
      console.error(err);
      setErrors({ form: authErrors(String(err), "reset") });
    } finally {
      setLoading(false);
    }
  }

  if (status === "checking") {
    return (
      <div role="status" className="p-8 text-sm text-alisto-earth">
        Sandali lang...
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <AuthLayout
        title="Hindi Valid ang Link"
        subtitle="Nag-expire na o nagamit na ang link na ito. Humiling ng bago."
        onSubmit={(e) => e.preventDefault()}
        footer={
          <>
            Gusto mong bumalik?{" "}
            <Link
              to="/login"
              className="font-semibold text-alisto-primary hover:underline"
            >
              Mag-log In
            </Link>
          </>
        }
      >
        <Link
          to="/forgot-password"
          className={`${submitClass} no-underline`}
        >
          Humiling ng Bagong Link <ArrowRight size={17} />
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Magpalit ng Password"
      subtitle="Maglagay ng bagong password para sa iyong account."
      onSubmit={handleSubmit}
    >
      <div className="space-y-4">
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
              <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
              {errors.password}
            </p>
          )}
          <PasswordStrength password={password} />
        </div>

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
              <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
              {errors.confirm}
            </p>
          )}
        </div>
      </div>

      {errors.form && (
        <p role="alert" className={`mt-4 ${errorClass}`}>
          <CircleAlert size={15} className="mt-px shrink-0" aria-hidden="true" />
          {errors.form}
        </p>
      )}
      {done && (
        <p role="status" className={`mt-4 ${infoClass}`}>
          Napalitan na ang password. Ipinapasok ka na...
        </p>
      )}

      <button type="submit" disabled={loading || done} className={`mt-5 ${submitClass}`}>
        {loading ? "Sine-save..." : "Palitan ang Password"}
        {!loading && <ArrowRight size={17} />}
      </button>
    </AuthLayout>
  );
}