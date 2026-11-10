import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthLayout } from "../../components/auth";
import { requestPasswordReset } from "../../lib/services/auth";
import { authErrors } from "../../lib/authErrors";

import {
  inputClass,
  labelClass, submitClass,
  headerLinkClass,
  errorClass,
  infoClass
} from "../../components/auth/AuthStyles";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    setError("");
    setSent(false);

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      return setError("Ilagay ang tamang email address.");
    }

    setLoading(true);
    try {
      const res = await requestPasswordReset(email.trim());

      if (res.error) {
        console.error(res.error);
        return setError(authErrors(res.error, "forgot"));
      }
      setSent(true);
    } catch (err) {
      console.error(err);
      setError(authErrors(String(err), "forgot"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Nakalimutan ang Password?"
      subtitle="Ilagay ang iyong email at padadalhan ka namin ng link para magpalit ng password."
      onSubmit={handleSubmit}
      headerRight={<Link to="/login" className={headerLinkClass}>Mag-log In</Link>}
    >
      <div>
        <label htmlFor="email" className={labelClass}>Email</label>
        <input id="email" type="email" autoComplete="email" value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="halimbawa@email.com" className={inputClass} />
      </div>

      {error && <p role="alert" className={`mt-4 ${errorClass}`}>{error}</p>}
      {sent && (
        <p role="status" className={`mt-4 ${infoClass}`}>
          Kung may account sa email na ito, nagpadala kami ng link para palitan ang password.
          Tingnan ang iyong inbox, pati ang spam folder.
        </p>
      )}

      <button type="submit" disabled={loading} className={`mt-5 ${submitClass}`}>
        {loading ? "Ipinapadala..." : sent ? "Ipadala Muli" : "Ipadala ang Link"}
        {!loading && <ArrowRight size={17} />}
      </button>

      <p className="mt-4 text-center text-sm text-[#665B49]">
        Naalala mo na?{" "}
        <Link to="/login" className="font-semibold text-[#493D50] underline">Bumalik sa Mag-log In</Link>
      </p>
    </AuthLayout>
  );
}