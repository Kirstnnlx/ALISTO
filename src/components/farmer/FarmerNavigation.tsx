import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { signOut } from "../../lib/services/auth";

const navigationItems = [
  { label: "Dashboard", path: "/farmer/dashboard", available: true },
  { label: "Mag-ulat ng Problema", path: "", available: false },
  { label: "Aking mga Ulat", path: "", available: false },
  { label: "Mga Paalala at Abiso", path: "", available: false },
  { label: "Aking Profile", path: "", available: false },
];

export default function FarmerNavigation() {
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  async function handleSignOut() {
    setSignOutError("");

    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch {
      setSignOutError("Hindi makapag-logout. Pakisubukang muli.");
    }
  }

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div className="text-xl font-bold text-[#493D50]">ALIS'TO</div>

          <div className="flex items-center gap-3">
            <span
              role="img"
              aria-label="Mga notipikasyon — hindi pa available"
              title="Mga notipikasyon — malapit nang maging available"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-[#493D50]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                <path d="M10 21h4" />
              </svg>
            </span>

            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-controls="farmer-navigation"
              className="rounded-lg border px-3 py-2 text-sm text-[#493D50] md:hidden"
            >
              {menuOpen ? "Isara" : "Menu"}
            </button>
          </div>
        </div>

        <nav
          id="farmer-navigation"
          aria-label="Nabigasyon ng magsasaka"
          className={`${menuOpen ? "flex" : "hidden"} mt-4 flex-col gap-2 md:flex md:flex-row md:items-center md:gap-5`}
        >
          {navigationItems.map((item) =>
            item.available ? (
              <NavLink
                key={item.label}
                to={item.path}
                onClick={() => setMenuOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm ${
                    isActive
                      ? "bg-green-100 font-semibold text-green-800"
                      : "text-[#493D50] hover:bg-gray-100"
                  }`
                }
              >
                {item.label}
              </NavLink>
            ) : (
              <span
                key={item.label}
                className="cursor-not-allowed rounded-lg px-3 py-2 text-sm text-gray-400"
                title="Malapit nang maging available"
                aria-disabled="true"
              >
                {item.label} (Malapit na)
              </span>
            ),
          )}

          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-full bg-red-400 px-4 py-2 text-sm text-white md:ml-auto"
          >
            Mag-logout
          </button>
        </nav>

        {signOutError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {signOutError}
          </p>
        )}
      </div>
    </header>
  );
}
