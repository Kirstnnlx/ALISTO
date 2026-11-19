import { ArrowRight, Bug, CloudSun, ShieldCheck, Sparkles } from "lucide-react";
import { submitClass } from "../auth/AuthStyles";

type OnboardingStep1WelcomeProps = {
  farmerName?: string | null;
  onNext: () => void;
};

export default function OnboardingStep1Welcome({
  farmerName,
  onNext,
}: OnboardingStep1WelcomeProps) {
  const displayName = farmerName?.trim() || "Magsasaka";
  const firstName = displayName.split(/\s+/)[0];

  const features = [
    {
      icon: Bug,
      title: "Mabilisang Pag-uulat ng Peste at Sakit",
      description:
        "Kunan ng litrato at i-ulat ang napansing banta sa pananim upang maagapan agad.",
      bg: "bg-[#FFF0D5]",
      color: "text-[#B3681E]",
    },
    {
      icon: CloudSun,
      title: "Alerto sa Panahon at Sakahan",
      description:
        "Alamin ang kalagayan ng panahon at mga babala sa iyong barangay sa Batangas.",
      bg: "bg-[#EBF2DD]",
      color: "text-[#4A6A22]",
    },
    {
      icon: ShieldCheck,
      title: "Katuwang sa Tamang Desisyon",
      description:
        "Makatanggap ng ekspertong gabay at mga napapanahong abiso para sa masaganang ani.",
      bg: "bg-[#F3EBF4]",
      color: "text-[#493D50]",
    },
  ];

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/80 bg-alisto-surface p-6 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:p-10 lg:p-12">
      {/* top welcome hero with maya */}
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
        {/* left column: greeting & maya introduction */}
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full bg-alisto-pill-bg px-3.5 py-1.5 text-xs font-bold text-alisto-primary">
            <Sparkles size={14} className="text-alisto-terracotta" />
            <span>Maligayang Pagdating sa ALIS&apos;TO</span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-alisto-primary sm:text-4xl lg:text-[40px] lg:leading-[1.15]">
            Kumusta, <span className="text-alisto-leaf">{firstName}</span>!
          </h1>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-alisto-earth sm:text-lg">
            Ang <strong>ALIS&apos;TO</strong> ay katuwang mo sa pag-aalaga ng iyong sakahan.
            Tutulungan ka naming manatiling handa, makakuha ng mahahalagang
            impormasyon, at mapangalagaan ang iyong mga pananim.
          </p>
        </div>

        {/* right column: maya mascot & speech bubble */}
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <div className="relative flex flex-col items-center">
            {/* Maya Speech Bubble */}
            <div className="relative mb-3 max-w-[280px] rounded-[22px] border border-alisto-bubble-border bg-alisto-bubble-bg px-4 py-3 text-center shadow-[0_8px_25px_rgba(73,61,80,0.08)] sm:max-w-[300px] sm:px-5 sm:py-3.5">
              <p className="text-xs font-semibold leading-relaxed text-alisto-primary sm:text-sm">
                Ako si <strong className="font-extrabold text-alisto-leaf">Maya</strong>!
                Narito ako para gabayan ka sa buong proseso ng iyong onboarding.
              </p>
              {/* bubble tail pointing down */}
              <span
                aria-hidden="true"
                className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 border-b border-r border-alisto-bubble-border bg-alisto-bubble-bg"
              />
            </div>

            {/* maya image */}
            <img
              src="/images/mascot/maya-welcome.png"
              alt="Maya, ang AI assistant mascot ng ALIS'TO"
              className="h-44 w-auto object-contain drop-shadow-[0_12px_20px_rgba(73,61,80,0.18)] sm:h-52 lg:h-56"
            />
          </div>
        </div>
      </div>

      {/* 3 core highlights */}
      <div className="mt-8 sm:mt-10">
        <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-alisto-earth">
          Bakit Mahalaga ang ALIS&apos;TO?
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {features.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="flex flex-col rounded-2xl border border-alisto-surface-border bg-white/75 p-5 transition-transform hover:-translate-y-0.5"
              >
                <div
                  className={`mb-3.5 flex h-10 w-10 items-center justify-center rounded-xl ${item.bg} ${item.color}`}
                >
                  <Icon size={20} strokeWidth={2} />
                </div>
                <h3 className="text-sm font-bold text-alisto-primary sm:text-base">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-alisto-earth sm:text-sm">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* call to action button */}
      <div className="mt-8 flex justify-end sm:mt-10">
        <button
          type="button"
          onClick={onNext}
          className={`w-full sm:w-auto sm:min-w-[220px] ${submitClass} shadow-md`}
        >
          <span>Magsimula na</span>
          <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}