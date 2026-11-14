
import { useNavigate } from "react-router-dom";
import { signOut } from "../../lib/services/auth";

export default function OfficeDashboardPage() {
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    navigate("/login", { replace: true });
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-semibold text-[#493D50]">
        ALIS'TO — Office Dashboard
      </h1>

      <p className="mt-2 text-sm text-[#493D50]">
        Temporary office dashboard for RBAC testing.
      </p>

      <button
        type="button"
        onClick={handleSignOut}
        className="mt-4 rounded-full bg-red-400 px-4 py-2 text-sm text-white"
      >
        Sign out
      </button>
    </div>
  );
}
