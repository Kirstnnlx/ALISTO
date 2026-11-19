import type { FormEvent, ReactNode } from "react";
import { Sprout } from "lucide-react";

type Props = {
  title: string;
  subtitle: string;
  onSubmit: (e: FormEvent) => void;
  children: ReactNode;
  footer?: ReactNode;
  headerRight?: ReactNode;
};

export default function AuthLayout({ title, subtitle, onSubmit, children, footer, headerRight, }: Props) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-alisto-bg text-[#302D29]">
      <div
        className="fixed inset-0"
        style={{
          background: `
            radial-gradient(ellipse at 10% 10%, rgba(73, 61, 80, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse at 90% 15%, rgba(166, 111, 102, 0.25) 0%, transparent 52%),
            radial-gradient(ellipse at 85% 90%, rgba(162, 167, 123, 0.28) 0%, transparent 55%),
            radial-gradient(ellipse at 10% 95%, rgba(102, 91, 73, 0.25) 0%, transparent 55%),
            linear-gradient(135deg, #D8D0D9 0%, #E3D8D0 45%, #E6D8D1 75%, #DCE0D1 100%)
          `,
        }}
      />

      <header className="relative z-10 flex items-center justify-between px-6 py-6 md:px-12 lg:px-16">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-alisto-primary text-[#F4F2EA] shadow-md">
            <Sprout size={25} />
          </div>

          <div>
            <div className="text-2xl font-bold tracking-[0.12em] text-alisto-primary font-display">
              ALIS&apos;TO
            </div>
            <p className="text-[11px] tracking-wide text-alisto-earth">
              Kaagapay ng mga magsasakang Pilipino
            </p>
          </div>
        </div>
        {headerRight && <div>{headerRight}</div>}
      </header>

      <main className="relative z-10 flex min-h-[calc(100vh-100px)] items-center justify-center px-4 py-6 sm:px-6">
        <form
          onSubmit={onSubmit}
          noValidate
          className="w-full max-w-140 rounded-[28px] border border-white/80 bg-alisto-surface px-6 py-8 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:px-10"
        >
          <div className="mb-5 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-alisto-pill-bg text-alisto-primary">
              <Sprout size={26} strokeWidth={1.7} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-alisto-primary sm:text-[28px]">{title}</h1>
            <p className="mt-1.5 text-sm text-alisto-earth">{subtitle}</p>
          </div>
          {children}

          {footer && (
            <div className="mt-5 text-center text-sm text-alisto-earth">
              {footer}
            </div>
          )}
        </form>
      </main>
    </div>
  );
}