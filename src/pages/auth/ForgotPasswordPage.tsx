import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { AuthLayout } from "../../components/auth";
import { requestPasswordReset } from "../../lib/services/auth";

import {
  inputClass,
  labelClass, submitClass,
  headerLinkClass,
  errorClass,
  infoClass
} from "../../components/auth/AuthStyles";

function friendlyError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("rate") || m.includes("seconds") || m.includes("too many"))
    return "Maghintay sandali bago humiling ulit.";
  return "Hindi naipadala ang email. Subukan muli.";
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();

    setError("");
    setSent(false);

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return setError("Ilagay ang tamang email address.");
    }

    setLoading(true);
    const res = await requestPasswordReset(email.trim());
    setLoading(false);

    if (res.error) {
      console.error(res.error);
      return setError(friendlyError(res.error));
    }
    setSent(true);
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