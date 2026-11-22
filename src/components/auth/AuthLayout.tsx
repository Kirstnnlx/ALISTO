
import type { FormEvent, ReactNode } from "react";

type Props = {
  title: string;
  subtitle: string;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
};

const LOGO_PATH = "/images/branding/ALISTO%20logo.png";

export default function AuthLayout({
  title,
  subtitle,
  onSubmit,
  children,
  footer,
  headerRight,
}: Props) {
  return (
    <div className="relative isolate min-h-screen overflow-x-hidden bg-[#FFFDF8] text-[#493D50]">
      {/* Warm ALIS'TO background */}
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

      {/* Header branding */}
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

        {headerRight && (
          <div className="shrink-0">{headerRight}</div>
        )}
      </header>

      {/* Authentication form */}
      <main className="relative z-10 flex min-h-[calc(100vh-110px)] items-center justify-center px-4 py-7 sm:px-6 sm:py-10">
        <form
          onSubmit={onSubmit}
          noValidate
          className="w-full max-w-[560px] rounded-[20px] border-2 border-[#C9B9A3] bg-[#FFFDF7] px-5 py-8 shadow-[0_12px_38px_rgba(73,61,80,0.10)] sm:rounded-[24px] sm:px-10 sm:py-10"
        >
          {/* Form heading — no duplicate logo */}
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
