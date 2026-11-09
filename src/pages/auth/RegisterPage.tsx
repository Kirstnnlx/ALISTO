import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { signUpFarmer, signInWithGoogle } from "../../lib/auth";
import AuthLayout from "../../components/auth/AuthLayout";
import GoogleButton from "../../components/auth/GoogleButton";
import Divider from "../../components/auth/Divider";
import PasswordInput from "../../components/auth/PasswordInput";
import BarangaySelect from "../../components/auth/BarangaySelect";
import GpsPicker, { type Coords } from "../../components/auth/GpsPicker";
import { inputClass, labelClass, submitClass, headerLinkClass, errorClass, infoClass } from "../../components/auth/AuthStyles";

function friendlyError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes("already registered")) return "May account na ang email na ito. Subukang mag-log in.";
  if (m.includes("database error")) return "Hindi nagawa ang account. Maaaring gamit na ang numero ng cellphone.";
  if (m.includes("password")) return "Masyadong mahina ang password. Gumamit ng hindi bababa sa 8 character.";
  if (msg.startsWith("Invalid mobile")) return "Hindi tamang numero ng cellphone. Gamitin ang 09XX XXX XXXX.";
  return "May naganap na error. Subukan muli.";
}

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [barangay, setBarangay] = useState("");
  const [coords, setCoords] = useState<Coords>(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");

    if (fullName.trim().length < 2) return setError("Ilagay ang iyong buong pangalan.");
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Ilagay ang tamang email address.");
    if (password.length < 8) return setError("Ang password ay dapat hindi bababa sa 8 character.");
    if (!barangay) return setError("Pumili ng barangay.");
    if (!consent) return setError("Kailangan mong sumang-ayon sa Privacy Notice.");

    setLoading(true);
    const res = await signUpFarmer({
      fullName: fullName.trim(),
      mobile,
      email: email.trim(),
      password,
      barangay,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
    });
    setLoading(false);

    if (res.error) {
      console.error(res.error);
      return setError(friendlyError(res.error));
    }

    if (res.data?.session) navigate("/test-profile");
    else setInfo("Naipadala na ang email. Tingnan ang iyong inbox para kumpirmahin ang account.");
  }

  async function handleGoogle() {
    setError("");
    const r = await signInWithGoogle();
    if (r.error) setError("Hindi makapag-sign in gamit ang Google. Subukan muli.");
  }

  // temporary ui
  return (
    <AuthLayout
      title="Gumawa ng Account"
      subtitle="Maging bahagi ng ALIS'TO para sa mas maayos na pangangalaga sa iyong sakahan."
      onSubmit={handleSubmit}
      headerRight={
        <>
          <span className="hidden text-sm text-[#493D50] sm:block">May account ka na?</span>
          <Link to="/login" className={headerLinkClass}>Mag-log In</Link>
        </>
      }
    >
      <GoogleButton label="Magpatuloy gamit ang Google" onClick={handleGoogle} />
      <p className="mt-2 text-center text-[11px] leading-5 text-[#665B49]">
        Pagkatapos mag-Google, hihingin namin ang iyong numero ng cellphone at barangay.
      </p>

      <Divider text="O ILAGAY ANG IYONG IMPORMASYON" />

      <div className="space-y-4">
        <div>
          <label htmlFor="fullName" className={labelClass}>Buong Pangalan *</label>
          <input id="fullName" type="text" autoComplete="name" value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Ilagay ang iyong buong pangalan" className={inputClass} />
        </div>
        <div>
          <label htmlFor="mobile" className={labelClass}>Numero ng Cellphone *</label>
          <input id="mobile" type="tel" inputMode="numeric" autoComplete="tel" value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            placeholder="09XX XXX XXXX" className={inputClass} />
        </div>
        <div>
          <label htmlFor="email" className={labelClass}>Email *</label>
          <input id="email" type="email" autoComplete="email" value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="halimbawa@email.com" className={inputClass} />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password *</label>
          <PasswordInput id="password" value={password} onChange={setPassword}
            placeholder="Hindi bababa sa 8 character" autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="barangay" className={labelClass}>Barangay (Lungsod ng Batangas) *</label>
          <BarangaySelect value={barangay} onChange={setBarangay} />
        </div>
        <GpsPicker value={coords} onChange={setCoords} />
      </div>

      <label className="mt-5 flex items-start gap-3 text-xs leading-5 text-[#665B49]">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[#493D50]" />
        <span>
          Sumasang-ayon ako na gamitin ang aking impormasyon ayon sa{" "}
          <Link to="/privacy" className="font-semibold underline">Privacy Notice</Link>.
        </span>
      </label>

      {error && <p role="alert" className={`mt-4 ${errorClass}`}>{error}</p>}
      {info && <p role="status" className={`mt-4 ${infoClass}`}>{info}</p>}

      <button type="submit" disabled={loading} className={`mt-5 ${submitClass}`}>
        {loading ? "Ginagawa ang account..." : "Gumawa ng Account"}
        {!loading && <ArrowRight size={17} />}
      </button>

      <div className="mt-3 flex items-center justify-center gap-2 text-center text-[11px] text-[#665B49]">
        <ShieldCheck size={15} className="shrink-0 text-[#26824F]" />
        <span>Ligtas at pribado ang iyong impormasyon.</span>
      </div>
    </AuthLayout>
  );
}