import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { ChevronRight, LogOut, Pencil, RefreshCw } from "lucide-react";

import FarmerNavigation from "../../components/farmer/FarmerNavigation";
import FarmerFarmMap from "../../components/farmer/FarmerFarmMap";
import ProfileIllustration from "../../components/farmer/ProfileIllustration";
import AlistoLoadingScreen from "../../components/common/AlistoLoadingScreen";

import { supabase } from "../../lib/supabase";

// TYPES

type FarmerProfile = {
  fullName: string;
  email: string;
  mobileNumber: string;
  barangay: string;
  latitude: number | null;
  longitude: number | null;
  crops: string[];
};

type IllustrationName =
  | "identity"
  | "email"
  | "phone"
  | "location"
  | "crops"
  | "security";

// PROFILE HEADER

function ProfileHeader() {
  return (
    <section
      className="
        overflow-hidden
        rounded-[16px]
        border border-[#BA9E8C]
        bg-white
        shadow-[0_4px_14px_rgba(100,73,51,0.08)]
      "
    >
      {/* SUNSET BANNER */}

      <div
        className="
          relative isolate flex
          min-h-[120px] items-center
          overflow-hidden
          px-5 py-6
          sm:min-h-[145px] sm:px-7
        "
        style={{
          background:
            "linear-gradient(115deg, #FBEDE3 0%, #F3DED0 53%, #E9B69D 100%)",
        }}
      >
        {/* Header illustration */}

        <svg
          viewBox="0 0 190 150"
          preserveAspectRatio="xMaxYMax meet"
          aria-hidden="true"
          className="
            pointer-events-none
            absolute bottom-0 right-0
            -z-10 h-full w-[46%]
          "
        >
          {/* Sunset */}

          <circle cx="143" cy="35" r="29" fill="#FBE2B4" />

          {/* Mountains */}

          <path d="M0 150Q48 67 95 112Q144 56 190 88V150Z" fill="#C8AA93" />

          <path d="M18 150Q80 98 128 125Q164 95 190 107V150Z" fill="#A0A487" />

          <path d="M36 150Q120 117 190 130V150Z" fill="#82906B" />

          {/* Field details */}

          <path
            d="M91 150L128 125M119 150L148 128M148 150L169 130"
            stroke="#C4CCA7"
            strokeWidth="1.8"
          />

          {/* Profile identity card */}

          <g transform="translate(55 27) rotate(9 45 50)">
            <rect
              x="-7"
              y="10"
              width="83"
              height="102"
              rx="8"
              fill="#BF8E73"
              opacity=".55"
              transform="rotate(-17 35 50)"
            />

            <rect
              width="86"
              height="108"
              rx="9"
              fill="#B28B70"
              stroke="#987158"
              strokeWidth="1.5"
            />

            <rect x="6" y="6" width="74" height="96" rx="5" fill="#FFF9EB" />

            {/* Portrait area */}

            <rect x="15" y="17" width="56" height="48" rx="5" fill="#BDDCE5" />

            <path d="M23 65V57Q23 46 43 46Q63 46 63 57V65Z" fill="#498736" />

            <ellipse cx="43" cy="35" rx="12" ry="14" fill="#DCA66D" />

            <path
              d="M31 35Q26 15 43 18Q60 19 55 35L46 26L31 32Z"
              fill="#493023"
            />

            <circle cx="39" cy="35" r="1.4" fill="#493023" />

            <circle cx="47" cy="35" r="1.4" fill="#493023" />

            <path
              d="M39 41Q43 44 47 41"
              stroke="#985A37"
              strokeWidth="1.3"
              fill="none"
              strokeLinecap="round"
            />

            {/* Identity card information */}

            <path
              d="M16 77H70M16 85H62M16 93H50"
              stroke="#C7B29F"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Clip */}

            <rect x="27" y="-7" width="32" height="17" rx="5" fill="#45634F" />

            <rect x="36" y="-3" width="14" height="4" rx="2" fill="#DCE1CE" />
          </g>

          {/* Decorative plants */}

          <path
            d="M174 150V109M174 126L164 117M174 137L184 128"
            stroke="#557B43"
            strokeWidth="2"
            fill="none"
          />

          <ellipse
            cx="164"
            cy="117"
            rx="3.5"
            ry="7"
            fill="#6D9B4F"
            transform="rotate(-40 164 117)"
          />

          <ellipse
            cx="184"
            cy="128"
            rx="3.5"
            ry="7"
            fill="#6D9B4F"
            transform="rotate(40 184 128)"
          />
        </svg>

        {/* Header text */}

        <div className="max-w-[63%]">
          <h1
            className="
              font-[family-name:var(--font-display)]
              text-[25px] font-extrabold
              leading-tight text-[#493548]
              sm:text-[30px]
            "
          >
            Aking Profile
          </h1>

          <p
            className="
              mt-2 text-[11px]
              leading-relaxed text-[#795D44]
              sm:text-[13px]
            "
          >
            Ang iyong impormasyon at sakahan.
          </p>
        </div>
      </div>
    </section>
  );
}

// SECTION HEADING

function SectionHeading({
  title,
  editable = false,
}: {
  title: string;
  editable?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2
        className="
          text-[14px] font-extrabold
          text-[#493548]
          sm:text-[16px]
        "
      >
        {title}
      </h2>

      {editable && (
        <button
          type="button"
          disabled
          title="Malapit na"
          className="
            flex shrink-0 items-center
            justify-center gap-1.5
            rounded-full
            text-[#93644F]
          "
          style={{
            padding: "7px 12px",
            border: "1px solid #BE9C87",
            backgroundColor: "#FFFDF8",
            boxShadow: "none",
            cursor: "not-allowed",
            opacity: 0.7,
          }}
        >
          <Pencil size={12} strokeWidth={1.8} />

          <span
            style={{
              fontSize: "11px",
              fontWeight: 600,
              lineHeight: "15px",
            }}
          >
            Baguhin
          </span>
        </button>
      )}
    </div>
  );
}

// PERSONAL INFORMATION ROW

function ProfileInfoRow({
  illustration,
  label,
  value,
}: {
  illustration: IllustrationName;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3.5 py-3.5">
      <ProfileIllustration
        name={illustration}
        className="h-[48px] w-[48px] sm:h-[54px] sm:w-[54px]"
      />

      <div className="min-w-0 flex-1">
        <p
          className="
            text-[11px] font-medium
            text-[#92735F]
            sm:text-[12px]
          "
        >
          {label}
        </p>

        <p
          className="
            mt-1 break-words
            text-[13px] font-semibold
            leading-relaxed text-[#493548]
            sm:text-[14px]
          "
        >
          {value || "Walang nakasaad"}
        </p>
      </div>
    </div>
  );
}

// PERSONAL INFORMATION

function PersonalInformationCard({ profile }: { profile: FarmerProfile }) {
  return (
    <section className="space-y-3">
      <SectionHeading title="Personal na Impormasyon" editable />

      <div
        className="
          divide-y divide-[#EBE1D6]
          rounded-[14px]
          border-[1.5px] border-[#BA9E8C]
          bg-white px-4 py-1
          shadow-[0_3px_10px_rgba(100,73,51,0.05)]
          sm:px-5
        "
      >
        <ProfileInfoRow
          illustration="identity"
          label="Buong Pangalan"
          value={profile.fullName}
        />

        <ProfileInfoRow
          illustration="email"
          label="Email"
          value={profile.email}
        />

        <ProfileInfoRow
          illustration="phone"
          label="Numero ng Telepono"
          value={profile.mobileNumber}
        />
      </div>
    </section>
  );
}

// FARM INFORMATION

function FarmInformationCard({ profile }: { profile: FarmerProfile }) {
  const hasFarmLocation =
    profile.latitude !== null &&
    profile.longitude !== null &&
    Number.isFinite(profile.latitude) &&
    Number.isFinite(profile.longitude) &&
    Math.abs(profile.latitude) <= 90 &&
    Math.abs(profile.longitude) <= 180;

  return (
    <section className="space-y-3">
      <SectionHeading title="Aking Sakahan" editable />

      <div
        className="
          overflow-hidden
          rounded-[14px]
          border-[1.5px] border-[#A3AE8D]
          bg-white p-4
          shadow-[0_3px_10px_rgba(100,73,51,0.05)]
          sm:p-5
        "
      >
        {/* FARM LOCATION */}

        <div className="flex items-center gap-3.5">
          <ProfileIllustration
            name="location"
            className="h-[50px] w-[50px] sm:h-[56px] sm:w-[56px]"
          />

          <div className="min-w-0 flex-1">
            <p
              className="
                text-[11px] font-medium
                text-[#92735F]
                sm:text-[12px]
              "
            >
              Lokasyon ng Sakahan
            </p>

            <p
              className="
                mt-1 break-words
                text-[14px] font-bold
                text-[#493548]
                sm:text-[15px]
              "
            >
              {profile.barangay || "Walang nakasaad"}
            </p>
          </div>
        </div>

        {/* INTERACTIVE FARM MAP */}

        <div
          className="
            relative isolate mt-4
            overflow-hidden rounded-[10px]
            border border-[#BCC6AE]
            bg-[#F2F5EB]
          "
        >
          {hasFarmLocation ? (
            <FarmerFarmMap
              barangay={profile.barangay}
              latitude={profile.latitude}
              longitude={profile.longitude}
            />
          ) : (
            <div
              className="
                flex min-h-[170px]
                flex-col items-center
                justify-center gap-2
                px-5 py-6 text-center
              "
            >
              <ProfileIllustration name="location" className="h-14 w-14" />

              <p className="text-[13px] font-semibold text-[#657D46]">
                Wala pang nakatalang lokasyon
              </p>

              <p className="text-[11px] leading-relaxed text-[#92735F]">
                Dito makikita ang lokasyon ng iyong sakahan.
              </p>
            </div>
          )}
        </div>

        {/* DIVIDER */}

        <div className="my-5 h-px bg-[#E3E7DC]" />

        {/* REGISTERED CROPS */}

        <div className="flex items-center gap-3.5">
          <ProfileIllustration
            name="crops"
            className="h-[50px] w-[50px] sm:h-[56px] sm:w-[56px]"
          />

          <div className="min-w-0 flex-1">
            <h3
              className="
                text-[14px] font-bold
                text-[#493548]
                sm:text-[15px]
              "
            >
              Mga Pananim
            </h3>

            <p
              className="
                mt-1 text-[11px]
                text-[#92735F]
                sm:text-[12px]
              "
            >
              {profile.crops.length} nakarehistrong pananim
            </p>
          </div>
        </div>

        {/* CROP PILLS */}

        {profile.crops.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {profile.crops.map((crop) => (
              <span
                key={crop}
                className="
                  rounded-full
                  border border-[#A9B394]
                  bg-[#F5F7EF]
                  px-3.5 py-1.5
                  text-[12px] font-medium
                  text-[#657D46]
                "
              >
                {crop}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-[12px] text-[#92735F]">
            Wala pang nakarehistrong pananim.
          </p>
        )}
      </div>
    </section>
  );
}

// ACCOUNT SECURITY

function AccountSecurityCard() {
  return (
    <section className="space-y-3">
      <SectionHeading title="Seguridad ng Account" />

      <button
        type="button"
        disabled
        title="Malapit na"
        className="
          flex w-full items-center
          gap-3.5 rounded-[14px]
          text-left
        "
        style={{
          padding: "16px",
          border: "1.5px solid #B8A6B5",
          backgroundColor: "#FFFFFF",
          boxShadow: "0 3px 10px rgba(100,73,51,0.05)",
          cursor: "not-allowed",
        }}
      >
        <ProfileIllustration name="security" className="h-[50px] w-[50px]" />

        <span className="block min-w-0 flex-1">
          <span
            className="
              block text-[13px]
              font-bold text-[#493548]
              sm:text-[14px]
            "
          >
            Baguhin ang Password
          </span>

          <span
            className="
              mt-1 block text-[11px]
              font-normal leading-relaxed
              text-[#92735F]
            "
          >
            Panatilihing ligtas ang iyong account.
          </span>

          <span
            className="
              mt-1 block text-[10px]
              font-medium text-[#A78670]
            "
          >
            Malapit na
          </span>
        </span>

        <ChevronRight size={18} className="shrink-0 text-[#A78670]" />
      </button>
    </section>
  );
}

// MAIN PROFILE PAGE

export default function FarmerProfilePage() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState<FarmerProfile | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const [reloadKey, setReloadKey] = useState(0);

  const [signingOut, setSigningOut] = useState(false);

  const [logoutError, setLogoutError] = useState<string | null>(null);

  // LOAD REGISTERED PROFILE

  useEffect(() => {
    let cancelled = false;

    async function loadProfile() {
      setLoading(true);
      setError(null);

      try {
        const {
          data: { user },
          error: authError,
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error(
            "Hindi makuha ang iyong account. Mangyaring mag-login muli.",
          );
        }

        const { data, error: profileError } = await supabase
          .from("profiles")
          .select(
            "full_name, mobile_number, barangay, latitude, longitude, crops",
          )
          .eq("id", user.id)
          .single();

        if (profileError || !data) {
          throw new Error("Hindi makuha ang iyong impormasyon. Subukan muli.");
        }

        const registeredCrops: string[] = Array.isArray(data.crops)
          ? Array.from(
              new Set(
                data.crops
                  .filter(
                    (crop): crop is string =>
                      typeof crop === "string" && crop.trim().length > 0,
                  )
                  .map((crop) => crop.trim()),
              ),
            )
          : [];

        const farmerProfile: FarmerProfile = {
          fullName: data.full_name ?? "",
          email: user.email ?? "",
          mobileNumber: data.mobile_number ?? "",
          barangay: data.barangay ?? "",
          latitude: data.latitude ?? null,
          longitude: data.longitude ?? null,
          crops: registeredCrops,
        };

        if (!cancelled) {
          setProfile(farmerProfile);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "May problema sa pagkuha ng iyong profile.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProfile();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // LOGOUT

  async function handleLogout() {
    if (signingOut) return;

    setSigningOut(true);
    setLogoutError(null);

    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      navigate("/login", { replace: true });
    } catch {
      setLogoutError("Hindi makapag-logout. Subukan muli.");
    } finally {
      setSigningOut(false);
    }
  }

  // FULL-SCREEN LOADING

  if (loading) {
    return (
      <AlistoLoadingScreen message="Kinukuha ang iyong personal na impormasyon..." />
    );
  }

  return (
    <div
      className="
        relative isolate
        min-h-screen overflow-x-clip
        bg-[#FFFDF8] text-[#493D50]
      "
    >
      {/* SUNSET BACKGROUND */}

      <div
        aria-hidden="true"
        className="
          pointer-events-none
          absolute inset-0 -z-10
        "
        style={{
          background: `
            radial-gradient(
              ellipse 85% 650px at 0% 0%,
              rgba(255, 209, 139, 0.65),
              rgba(255, 234, 210, 0.3) 55%,
              transparent 80%
            ),
            radial-gradient(
              ellipse 95% 80% at 100% 100%,
              rgba(224, 161, 138, 0.25),
              transparent 70%
            )
          `,
        }}
      />

      {/* SHARED FARMER NAVIGATION */}

      <div className="relative z-20">
        <FarmerNavigation />
      </div>

      {/* PAGE CONTENT */}

      <main
        className="
          mx-auto w-full max-w-[560px]
          px-4 pb-32 pt-8
          sm:px-6 sm:pt-10
          lg:pb-16
        "
      >
        {/* ERROR STATE */}

        {!loading && error && (
          <div
            className="
              rounded-[14px]
              border border-[#D2AAA0]
              bg-white p-6 text-center
            "
          >
            <ProfileIllustration
              name="identity"
              className="mx-auto h-16 w-16"
            />

            <h2 className="mt-3 text-[16px] font-bold text-[#493548]">
              Hindi makuha ang profile
            </h2>

            <p
              role="alert"
              className="mt-2 text-[12px] leading-relaxed text-[#92735F]"
            >
              {error}
            </p>

            <button
              type="button"
              onClick={() => setReloadKey((current) => current + 1)}
              className="
                mt-4 inline-flex items-center
                justify-center gap-2
                rounded-full text-white
              "
              style={{
                backgroundColor: "#65851D",
                border: "1px solid #587717",
                padding: "10px 18px",
                fontSize: "12px",
                fontWeight: 600,
              }}
            >
              <RefreshCw size={14} />
              Subukan Muli
            </button>
          </div>
        )}

        {/* PROFILE CONTENT */}

        {!loading && !error && profile && (
          <div className="space-y-6">
            <ProfileHeader />

            <PersonalInformationCard profile={profile} />

            <FarmInformationCard profile={profile} />

            <AccountSecurityCard />

            {/* TEMPORARY EDIT NOTICE */}

            <p className="text-center text-[11px] text-[#92735F]">
              Malapit na ang pagbabago ng impormasyon at password.
            </p>

            {/* LOGOUT */}

            <div>
              <button
                type="button"
                disabled={signingOut}
                onClick={handleLogout}
                className="
                  flex min-h-[46px] w-full
                  cursor-pointer items-center
                  justify-center gap-2
                  rounded-[12px]
                  transition-colors
                "
                style={{
                  backgroundColor: "#FFF8F5",
                  border: "1.5px solid #D2AAA0",
                  color: "#A44B40",
                  boxShadow: "none",
                  fontSize: "13px",
                  fontWeight: 700,
                  opacity: signingOut ? 0.65 : 1,
                }}
              >
                <LogOut size={16} strokeWidth={1.9} />

                {signingOut ? "Nagla-logout..." : "Mag-logout"}
              </button>

              {logoutError && (
                <p
                  role="alert"
                  className="mt-2 text-center text-[12px] text-[#A44B40]"
                >
                  {logoutError}
                </p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
