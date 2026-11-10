import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { updatePassword } from "../../lib/services/auth";
import { getMyProfile, nextPathAfterLogin } from "../../lib/services/profile";
import { AuthLayout, PasswordInput } from "../../components/auth";

import {
  labelClass,
  submitClass,
  headerLinkClass,
  errorClass,
  infoClass
} from "../../components/auth/AuthStyles";

// checking - still checking the reset link
// ready    - link is valid; show the password form
// invalid  - link is expired or invalid
type Status = "checking" | "ready" | "invalid";

function friendlyError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("different")) return "Dapat iba ang bagong password sa dati.";
  if (m.includes("weak") || m.includes("at least")) return "Masyadong mahina ang password.";
  if (m.includes("session")) return "Nag-expire na ang link. Humiling ng bago.";
  return "Hindi napalitan ang password. Subukan muli.";
}

export default function ResetPasswordPage() {
  const navigate = useNavigate();

  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (status === "invalid") return;

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setStatus("ready");
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) setStatus("ready");
    });
    const timeout = setTimeout(() => setStatus((s) => (s === "checking" ? "invalid" : s)), 6000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(timeout);
    };
  });

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setError("");
    if (password.length < 8) {
      return setError("Ang password ay dapat hindi bababa sa 8 character.");
    }

    if (password !== confirm) {
      return setError("Hindi magkapareho ang dalawang password.");
    }

    setLoading(true);
    
    const res = await updatePassword(password);
    if (res.error) {
      console.error(res.error);
      setLoading(false);
      return setError(friendlyError(res.error));
    }
    const profile = await getMyProfile();
    setLoading(false);
    setDone(true);
    setTimeout(() => navigate(nextPathAfterLogin(profile), { replace: true }), 1500);
  }

  if (status === "checking") {
    return <div className="p-8 text-sm text-[#665B49]">Sandali lang...</div>;
  }

  if (status === "invalid") {
    return (
      <AuthLayout
        title="Hindi Valid ang Link"
        subtitle="Nag-expire na o nagamit na ang link na ito. Humiling ng bago."
        onSubmit={(e) => e.preventDefault()}
        headerRight={<Link to="/login" className={headerLinkClass}>Mag-log In</Link>}
      >
        <Link to="/forgot-password" className={`${submitClass} no-underline`}>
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
          <label htmlFor="password" className={labelClass}>Bagong Password</label>
          <PasswordInput id="password" value={password} onChange={setPassword}
            placeholder="Hindi bababa sa 8 character" autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="confirm" className={labelClass}>Ulitin ang Password</label>
          <PasswordInput id="confirm" value={confirm} onChange={setConfirm}
            placeholder="Ilagay muli ang password" autoComplete="new-password" />
        </div>
      </div>

      {error && <p role="alert" className={`mt-4 ${errorClass}`}>{error}</p>}
      {done && <p role="status" className={`mt-4 ${infoClass}`}>Napalitan na ang password. Ipinapasok ka na...</p>}

      <button type="submit" disabled={loading || done} className={`mt-5 ${submitClass}`}>
        {loading ? "Sine-save..." : "Palitan ang Password"}
        {!loading && <ArrowRight size={17} />}
      </button>
    </AuthLayout>
  );
}