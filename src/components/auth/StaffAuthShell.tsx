import type { FormEvent, ReactNode } from "react";
import { ShieldCheck, LockKeyhole } from "lucide-react";

interface StaffAuthShellProps {
  badge?: string;
  title: string;
  subtitle: string;
  onSubmit?: (e: FormEvent) => void;
  children: ReactNode;
}

/* =========================================
   STAFF AUTHENTICATION SHELL
   Shared by Office and Field Expert
========================================= */

export default function StaffAuthShell({
  badge = "Staff & Technical Portal",
  title,
  subtitle,
  onSubmit,
  children,
}: StaffAuthShellProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#EEF1F3] px-4 py-8 text-[#24343D] sm:px-6 sm:py-10">
      {/* =====================================
          AUTHENTICATION PANEL
      ===================================== */}

      <main className="w-full max-w-[450px]">
        <div className="overflow-hidden rounded-[12px] border border-[#BCC6CB] bg-white shadow-[0_8px_30px_rgba(36,52,61,0.07)]">
          {/* =================================
              INSTITUTIONAL BRAND HEADER
          ================================= */}

          <header className="bg-[#24343D] px-6 pb-5 pt-6 text-center sm:px-8 sm:pt-7">
            {/* OCVAS & ALIS'TO LOGOS */}

            <div className="flex items-center justify-center gap-4">
              {/* OCVAS LOGO */}

              <div className="relative flex h-[60px] w-[100px] shrink-0 items-center justify-center overflow-hidden">
                <img
                  src="/images/office/OCVAS-logo.png"
                  alt="OCVAS Logo"
                  className="absolute left-1/2 top-1/2 w-[145px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
                />
              </div>

              {/* LOGO SEPARATOR */}

              <div
                aria-hidden="true"
                className="h-10 w-px shrink-0 bg-[#60717B]"
              />

              {/* ALIS'TO LOGO */}

              <div className="flex h-[60px] w-[135px] shrink-0 items-center justify-center">
                <img
                  src="/images/branding/ALISTO%20logo.png"
                  alt="ALIS'TO Logo"
                  className="h-full w-full object-contain"
                  style={{
                    filter:
                      "drop-shadow(0.7px 0 0 white) drop-shadow(-0.7px 0 0 white) drop-shadow(0 0.7px 0 white) drop-shadow(0 -0.7px 0 white)",
                  }}
                />
              </div>
            </div>

            {/* =================================
                OFFICE IDENTIFICATION
            ================================= */}

            <div className="mt-3">
              <h2 className="font-display text-[20px] font-extrabold leading-tight tracking-tight text-white">
                Batangas City
              </h2>

              <p className="mt-1.5 text-[12px] font-medium leading-relaxed text-[#CED9DF]">
                Office of the City Veterinarian
                <br />
                and Agricultural Services
              </p>
            </div>

            {/* BRAND SEPARATOR */}

            <div className="mx-auto mb-3 mt-5 h-px w-full bg-[#465861]" />

            {/* =================================
                STAFF PORTAL IDENTIFIER
            ================================= */}

            <div className="flex items-center justify-center gap-2">
              <ShieldCheck
                size={15}
                strokeWidth={1.8}
                className="shrink-0 text-[#A8CDB7]"
                aria-hidden="true"
              />

              <span className="text-[10px] font-semibold uppercase tracking-[0.13em] text-[#D1E3DA]">
                {badge}
              </span>
            </div>
          </header>

          {/* ===================================
              AUTHENTICATION FORM CONTENT
          =================================== */}

          <section className="px-6 py-6 sm:px-8 sm:py-7">
            {/* FORM TITLE & DESCRIPTION */}

            <div className="mb-6">
              <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[#24343D]">
                {title}
              </h1>

              <p className="mt-2 text-[12px] leading-relaxed text-[#65757D]">
                {subtitle}
              </p>
            </div>

            {/* FORM CONTENT */}

            {onSubmit ? (
              <form onSubmit={onSubmit} noValidate>
                {children}
              </form>
            ) : (
              children
            )}

            {/* =================================
                AUTHORIZED ACCESS NOTICE
            ================================= */}

            <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-[#E0E5E8] pt-4">
              <LockKeyhole
                size={12}
                strokeWidth={1.8}
                className="shrink-0 text-[#65757D]"
                aria-hidden="true"
              />

              <span className="text-[11px] font-medium text-[#65757D]">
                For authorized personnel only
              </span>
            </div>
          </section>
        </div>

        {/* =====================================
            PORTAL FOOTER
        ===================================== */}

        <footer className="mt-5 space-y-1 text-center">
          <p className="text-[11px] font-semibold text-[#52636D]">
            Batangas City
          </p>

          <p className="text-[10px] leading-relaxed text-[#849198]">
            Agricultural Surveillance &amp; Field Response
          </p>
        </footer>
      </main>
    </div>
  );
}
