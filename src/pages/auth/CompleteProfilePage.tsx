// not final, i can't decide what should happen after the OAuth flow
// please fix as soon as possible

import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { getMyProfile, isProfileComplete, completeProfile } from "../../lib/profile";
import { signOut } from "../../lib/auth";
import AuthLayout from "../../components/auth/AuthLayout";
import BarangaySelect from "../../components/auth/BarangaySelect";
import GpsPicker, { type Coords } from "../../components/auth/GpsPicker";
import { inputClass, labelClass, submitClass, headerLinkClass, errorClass } from "../../components/auth/AuthStyles";

export default function CompleteProfilePage() {
  const navigate = useNavigate();
  
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [barangay, setBarangay] = useState("");
  const [coords, setCoords] = useState<Coords>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      const p = await getMyProfile();
      if (!p) return navigate("/login", { replace: true });
      if (isProfileComplete(p)) return navigate("/test-profile", { replace: true });
      setName(p.full_name);
      setReady(true);
    })();
  }, [navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await completeProfile({
      mobile,
      barangay,
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
    });
    setLoading(false);
    if (res.error) return setError(res.error);
    navigate("/test-profile", { replace: true });
  }

  async function handleLogout() {
    await signOut();
    navigate("/login", { replace: true });
  }

  if (!ready) return <div className="p-8 text-sm text-[#665B49]">Naglo-load...</div>;

  return (
    <AuthLayout
      title="Kumpletuhin ang Profile"
      subtitle={`Kumusta, ${name}! Kailangan namin ng ilang detalye para makatanggap ka ng mga babala sa iyong lugar.`}
      onSubmit={handleSubmit}
      headerRight={
        <button type="button" onClick={handleLogout} className={headerLinkClass}>Mag-log out</button>
      }
    >
      <div className="space-y-4">
        <div>
          <label htmlFor="mobile" className={labelClass}>Numero ng Cellphone *</label>
          <input id="mobile" type="tel" inputMode="numeric" autoComplete="tel" value={mobile}
            onChange={(e) => setMobile(e.target.value)} placeholder="09XX XXX XXXX" className={inputClass} />
        </div>
        <div>
          <label htmlFor="barangay" className={labelClass}>Barangay (Lungsod ng Batangas) *</label>
          <BarangaySelect value={barangay} onChange={setBarangay} />
        </div>
        <GpsPicker value={coords} onChange={setCoords} />
      </div>

      {error && <p role="alert" className={`mt-4 ${errorClass}`}>{error}</p>}

      <button type="submit" disabled={loading} className={`mt-5 ${submitClass}`}>
        {loading ? "Sine-save..." : "Magpatuloy"}
        {!loading && <ArrowRight size={17} />}
      </button>
    </AuthLayout>
  );
}