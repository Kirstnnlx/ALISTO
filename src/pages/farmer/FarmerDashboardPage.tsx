// initial, still empty

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { signOut } from "../../lib/services/auth";
import { getMyProfile } from "../../lib/services/profile";

export default function FarmerDashboardPage() {
  const navigate = useNavigate();

  const [name, setName] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMyProfile()
      .then((p) => {
        if (!p) {
          navigate("/login", { replace: true });
          return;
        }

        setName(p.full_name ?? p.full_name ?? "");
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [navigate]);

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  if (loading) return <p className="p-6 text-sm text-[#493D50]">Loading...</p>;

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-[#493D50]">Hello, {name}</h1>

      <button
        onClick={handleSignOut}
        className="mt-4 rounded-full bg-red-400 px-4 py-2 text-sm text-white"
      >
        Sign out
      </button>
    </div>
  );
}