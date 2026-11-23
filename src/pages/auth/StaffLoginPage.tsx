import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, CircleAlert } from "lucide-react";
import { signInWithEmail, signOut } from "../../lib/services/auth";
import {
  getMyProfile,
  isStaffRole,
  nextPathAfterLogin,
} from "../../lib/services/profile";
import StaffAuthShell from "../../components/auth/StaffAuthShell";
import { PasswordInput } from "../../components/auth";
import { inputClass, labelClass, submitClass, errorClass } from "../../components/auth/AuthStyles";

interface FormErrors {
  email?: string;
  password?: string;
  form?: string;
}

export default function StaffLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const activatedNotice = Boolean((location.state as { activated?: boolean } | null)?.activated);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    getMyProfile()
      .then((profile) => {
        if (profile && isStaffRole(profile.role) && profile.is_active) {
          navigate(nextPathAfterLogin(profile), { replace: true });
        }
      })
      .catch(() => {});
  }, [navigate]);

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

      navigate(nextPathAfterLogin(profile), { replace: true });
    } catch {
      setErrors({
        form: "Unable to sign in right now. Please check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <StaffAuthShell
      title="Staff Sign In"
      subtitle="Sign in with your assigned Municipal Office or Agricultural Expert credentials."
      onSubmit={handleSubmit}
      footer={
        <>
          Are you a farmer reporting a crop issue?{" "}
          <Link to="/login" className="font-semibold text-alisto-primary hover:underline">
            Go to Farmer Login
          </Link>
        </>
      }
    >
      {activatedNotice && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-alisto-leaf/30 bg-alisto-leaf/10 p-3.5 text-xs font-medium text-alisto-primary"
        >
          <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-alisto-leaf" />
          <span>
            Your staff account has been activated. Please sign in with your email and new password.
          </span>
        </div>
      )}

      <div className="space-y-4">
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
              setErrors((prev) => ({ ...prev, email: undefined, form: undefined }));
            }}
            placeholder="name@batangascity.gov.ph"
            aria-invalid={Boolean(errors.email)}
            className={inputClass}
          />
          {errors.email && (
            <p role="alert" className={errorClass}>
              <CircleAlert size={15} aria-hidden="true" />
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="staff-password" className={labelClass}>
            Password
          </label>
          <PasswordInput
            ref={passwordRef}
            id="staff-password"
            value={password}
            onChange={(val) => {
              setPassword(val);
              setErrors((prev) => ({ ...prev, password: undefined, form: undefined }));
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
          />
          {errors.password && (
            <p role="alert" className={errorClass}>
              <CircleAlert size={15} aria-hidden="true" />
              {errors.password}
            </p>
          )}
        </div>
      </div>

      {errors.form && (
        <p role="alert" className={`mt-4 ${errorClass}`}>
          <CircleAlert size={15} aria-hidden="true" />
          {errors.form}
        </p>
      )}

      <button type="submit" disabled={loading} className={`mt-6 ${submitClass}`}>
        {loading ? "Signing in..." : "Sign In to Portal"}
        {!loading && <ArrowRight size={17} />}
      </button>
    </StaffAuthShell>
  );
}