import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { signInWithEmail, signInWithGoogle } from "../../lib/services/auth";
import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";
import { authErrors } from "../../lib/authErrors";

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
  headerLinkClass,
  errorClass,
} from "../../components/auth/AuthStyles";

const PROFILE_ERROR =
  "Naka-log in ngunit hindi makuha ang profile. I-refresh ang pahina.";

export default function LoginPage() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        if (p) navigate(nextPathAfterLogin(p), { replace: true });
      })
      .catch(() => {
        // not logged in or network isses: just show login form
      });
  }, [navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!email.trim() || !password) {
      return setError("Ilagay ang iyong email at password.");
    }

    setLoading(true);
    const res = await signInWithEmail(email.trim(), password);
    
    if (res.error) {
      console.error(res.error);
      setLoading(false);
      return setError(authErrors(res.error, "login"));
    }

    try {
      const profile = await getMyProfile();

      if (!profile) {
        setLoading(false);
        return setError(PROFILE_ERROR);
      }

      setLoading(false);
      navigate(nextPathAfterLogin(profile), { replace: true });
    } catch (err) {
      console.error(err);
      setLoading(false);
      setError(PROFILE_ERROR);
    }
  }

  async function handleGoogle() {
    if (loading) return;
    setError("");
    setLoading(true);

    const r = await signInWithGoogle();

    if (r.error) {
      console.error(r.error);
      setLoading(false);
      setError("Hindi makapag-sign in gamit ang Google. Subukan muli.");
    }
  }

  return (
    <AuthLayout
      title="Mag-log In"
      subtitle="Maligayang pagbabalik sa ALIS'TO."
      onSubmit={handleSubmit}
      headerRight={
        <>
          <span className="hidden text-sm text-[#493D50] sm:block">Wala ka pang account?</span>
          <Link to="/register" className={headerLinkClass}>Gumawa ng Account</Link>
        </>
      }
    >
      <GoogleButton label="Mag-log in gamit ang Google" onClick={handleGoogle} />

      <Divider text="O GAMITIN ANG IYONG EMAIL" />

      <div className="space-y-4">
        <div>
          <label htmlFor="email" className={labelClass}>Email</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="halimbawa@email.com" className={inputClass} />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password</label>
          <PasswordInput id="password" value={password} onChange={setPassword}
            placeholder="Ilagay ang iyong password" autoComplete="current-password"
          />
          <div className="mt-2 text-right">
            <Link to="/forgot-password" className="text-xs font-semibold text-[#493D50] underline">
              Nakalimutan ang password?
            </Link>
          </div>
        </div>
      </div>

      {error && <p role="alert" className={`mt-4 ${errorClass}`}>{error}</p>}

      <button type="submit" disabled={loading} className={`mt-5 ${submitClass}`}>
        {loading ? "Nagla-log in..." : "Mag-log In"}
        {!loading && <ArrowRight size={17} />}
      </button>
    </AuthLayout>
  );
}