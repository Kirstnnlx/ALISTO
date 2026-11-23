// layout design for office and expert auth
// temporary
// pls fix soon

import type { FormEvent, ReactNode } from "react";
import { ShieldCheck } from "lucide-react";
import AlistoLogo from "../AlistoLogo";

interface StaffAuthShellProps {
  badge?: string;
  title: string;
  subtitle: string;
  onSubmit?: (e: FormEvent) => void;
  footer?: ReactNode;
  children: ReactNode;
}

export default function StaffAuthShell({
  badge = "Staff & Technical Portal",
  title,
  subtitle,
  onSubmit,
  footer,
  children,
}: StaffAuthShellProps) {
  return (
    <div className="min-h-screen bg-[#F6F7F4] text-alisto-primary flex flex-col justify-between px-4 py-8 sm:px-6">
      <header className="mx-auto w-full max-w-md flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <AlistoLogo className="h-8 w-auto" />
          <div className="border-l border-alisto-primary/20 pl-2.5">
            <span className="block font-display text-sm font-bold tracking-tight text-alisto-primary">
              ALIS&apos;TO
            </span>
            <span className="block text-[11px] font-medium text-alisto-primary/65">
              Batangas City Agriculture
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-alisto-primary/15 bg-white px-3 py-1 text-xs font-medium text-alisto-primary/80 shadow-2xs">
          <ShieldCheck size={14} className="text-alisto-leaf" />
          {badge}
        </span>
      </header>

      <main className="mx-auto my-8 w-full max-w-md">
        <div className="rounded-2xl border border-alisto-primary/12 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-6">
            <h1 className="font-display text-2xl font-bold tracking-tight text-alisto-primary">
              {title}
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-alisto-primary/70">
              {subtitle}
            </p>
          </div>

          {onSubmit ? (
            <form onSubmit={onSubmit} noValidate>
              {children}
            </form>
          ) : (
            children
          )}

          {footer && (
            <div className="mt-6 border-t border-alisto-primary/10 pt-4 text-center text-xs text-alisto-primary/70">
              {footer}
            </div>
          )}
        </div>
      </main>

      <footer className="mx-auto w-full max-w-md text-center text-xs text-alisto-primary/55">
        City Veterinary and Agricultural Services Office &bull; Batangas City
      </footer>
    </div>
  );
}