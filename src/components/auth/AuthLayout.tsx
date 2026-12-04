import type { FormEvent, ReactNode } from "react";

type Props = {
  title: string;
  subtitle: string;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
  headingIcon?: ReactNode;
  variant?:
    | "default"
    | "login"
    | "register"
    | "forgot-password"
    | "reset-password";
};

const LOGO_PATH = "/images/branding/ALISTO%20logo.png";

const OCVAS_LOGO_PATH = "/images/office/OCVAS-logo.png";

const FARM_BANNER_PATH = "/images/branding/farmers.jpg";

const FARM_BACKGROUND_PATH = "/images/branding/login-background.jpg";

export default function AuthLayout({
  title,
  subtitle,
  onSubmit,
  children,
  footer,
  headerRight,
  headingIcon,
  variant = "default",
}: Props) {
  const isRecovery =
    variant === "forgot-password" || variant === "reset-password";

  const isCompact = variant === "login" || variant === "register" || isRecovery;

  /* =========================================
     FARMER AUTHENTICATION LAYOUT
  ========================================= */

  if (isCompact) {
    return (
      <div
        className="relative isolate flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 py-4 font-sans sm:px-6 sm:py-6"
        style={{
          backgroundColor: "#E3DAD8",
          color: "#493D50",
        }}
      >
        {/* =====================================
            FULL-SCREEN SUNSET FARM BACKGROUND
        ===================================== */}

        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <img
            src={FARM_BACKGROUND_PATH}
            alt=""
            className="h-full w-full object-cover object-center"
          />

          {/* EXISTING SUNSET OVERLAY */}

          <div
            className="absolute inset-0"
            style={{
              background: `
                linear-gradient(
                  145deg,
                  rgba(246, 231, 220, 0.78) 0%,
                  rgba(242, 234, 229, 0.65) 50%,
                  rgba(227, 218, 216, 0.78) 100%
                )
              `,
            }}
          />
        </div>

        {/* =====================================
            MAIN AUTHENTICATION PANEL
        ===================================== */}

        <main className="w-full max-w-[420px]">
          <div className="overflow-hidden rounded-[12px] border border-[#C9B9A3] bg-white shadow-[0_8px_30px_rgba(73,61,80,0.09)]">
            {/* =================================
                INSTITUTIONAL BRANDING
            ================================= */}

            <header
              className={`bg-white px-4 pb-3 pt-3 text-center sm:px-6 ${
                isRecovery ? "border-b border-[#E8E2D9]" : ""
              }`}
            >
              {/* OCVAS & ALIS'TO LOGOS */}

              <div className="flex items-center justify-center gap-2">
                {/* OCVAS LOGO */}

                <div className="relative flex h-[46px] w-[70px] shrink-0 items-center justify-center overflow-hidden">
                  <img
                    src={OCVAS_LOGO_PATH}
                    alt="OCVAS Logo"
                    className="absolute left-1/2 top-1/2 w-[106px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
                  />
                </div>

                {/* LOGO SEPARATOR */}

                <div
                  aria-hidden="true"
                  className="h-8 w-px shrink-0 bg-[#D8CCC0]"
                />

                {/* ALIS'TO LOGO */}

                <div className="flex h-[46px] w-[112px] shrink-0 items-center justify-center">
                  <img
                    src={LOGO_PATH}
                    alt="ALIS'TO"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              {/* BRAND TAGLINE */}

              <p className="mt-1 text-[10px] font-medium leading-relaxed tracking-[0.01em] text-alisto-earth">
                Kaagapay ng mga magsasakang Pilipino
              </p>

              {headerRight && (
                <div className="mt-2 flex justify-center">{headerRight}</div>
              )}
            </header>

            {/* =================================
                FARM PHOTOGRAPH BANNER

                Login and registration only.
                Hidden for password recovery.
            ================================= */}

            {!isRecovery && (
              <div className="relative h-[90px] w-full overflow-hidden sm:h-[110px]">
                <img
                  src={FARM_BANNER_PATH}
                  alt="Mga magsasaka sa bukid"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            )}

            {/* =================================
                AUTHENTICATION FORM
            ================================= */}

            <section
              className={`bg-white px-5 pb-5 sm:px-7 sm:pb-6 ${
                isRecovery ? "pt-6" : "pt-4"
              }`}
            >
              {/* FORM HEADING */}

              <div className="mb-4 text-center">
                {/* OPTIONAL PLAIN HEADING ICON */}

                {headingIcon && (
                  <div
                    aria-hidden="true"
                    className="mb-3 flex items-center justify-center text-alisto-primary"
                  >
                    {headingIcon}
                  </div>
                )}

                <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-alisto-primary">
                  {title}
                </h1>

                <p className="mt-1.5 text-[12px] leading-relaxed text-alisto-earth">
                  {subtitle}
                </p>
              </div>

              {/* FORM CONTENT */}

              <form
                onSubmit={onSubmit}
                noValidate
                className="farmer-login-form"
              >
                {children}
              </form>

              {/* FOOTER CONTENT */}

              {footer && (
                <div className="mt-4 text-center text-[12px] leading-relaxed text-alisto-earth">
                  {footer}
                </div>
              )}
            </section>
          </div>

          {/* =====================================
              OCVAS DISCLAIMER
          ===================================== */}

          <footer className="mx-auto mt-3 max-w-[370px] px-2 text-center">
            <p className="text-[10px] leading-relaxed text-alisto-earth">
              Ang website na ito ay pinangangasiwaan ng{" "}
              <span className="font-semibold text-alisto-primary">
                Office of the City Veterinarian and Agricultural Services
                (OCVAS)
              </span>{" "}
              ng Lungsod ng Batangas.
            </p>
          </footer>
        </main>
      </div>
    );
  }

  /* =========================================
     DEFAULT AUTHENTICATION LAYOUT

     Retained for other existing pages.
  ========================================= */

  return (
    <div className="relative isolate min-h-screen overflow-x-hidden bg-[#FFFDF8] text-[#493D50]">
      {/* WARM ALIS'TO BACKGROUND */}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: `
            radial-gradient(
              ellipse 85% 650px at 0% 0%,
              rgba(255, 209, 139, 0.78) 0%,
              rgba(255, 226, 173, 0.55) 28%,
              rgba(255, 240, 212, 0.28) 58%,
              transparent 100%
            ),
            radial-gradient(
              ellipse 95% 80% at 100% 100%,
              rgba(255, 209, 139, 0.68) 0%,
              rgba(255, 228, 183, 0.46) 28%,
              rgba(255, 241, 216, 0.24) 55%,
              transparent 100%
            ),
            #FFFDF8
          `,
        }}
      />

      {/* HEADER BRANDING */}

      <header className="relative z-10 flex items-center justify-between gap-4 px-5 py-5 sm:px-8 md:px-12 lg:px-16">
        <div className="flex min-w-0 flex-col items-start">
          <img
            src={LOGO_PATH}
            alt="ALIS'TO"
            className="h-11 w-auto max-w-full object-contain object-left sm:h-[52px]"
          />

          <p className="mt-1 text-[10px] font-medium tracking-[0.02em] text-[#795D44] sm:text-[11px]">
            Kaagapay ng mga magsasakang Pilipino
          </p>
        </div>

        {headerRight && <div className="shrink-0">{headerRight}</div>}
      </header>

      {/* AUTHENTICATION FORM */}

      <main className="relative z-10 flex min-h-[calc(100vh-110px)] items-center justify-center px-4 py-7 sm:px-6 sm:py-10">
        <form
          onSubmit={onSubmit}
          noValidate
          className="w-full max-w-[560px] rounded-[20px] border-2 border-[#C9B9A3] bg-[#FFFDF7] px-5 py-8 shadow-[0_12px_38px_rgba(73,61,80,0.10)] sm:rounded-[24px] sm:px-10 sm:py-10"
        >
          {/* FORM HEADING */}

          <div className="mb-7 text-center">
            <h1 className="font-display text-[25px] font-extrabold leading-tight tracking-tight text-[#493D50] sm:text-[30px]">
              {title}
            </h1>

            <p className="mx-auto mt-2 max-w-[400px] text-[12px] leading-relaxed text-[#795D44] sm:text-sm">
              {subtitle}
            </p>
          </div>

          {children}

          {footer && (
            <div className="mt-6 text-center text-[13px] leading-relaxed text-[#795D44] sm:text-sm">
              {footer}
            </div>
          )}
        </form>
      </main>
    </div>
  );
}
