import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CloudSun,
  FilePlus2,
  House,
  Leaf,
  Sparkles,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { submitClass } from "../auth/AuthStyles";

type OnboardingStep3TutorialProps = {
  onBack: () => void;
  onNext: () => void;
};

type TutorialModule = {
  id: number;
  tabTitle: string;
  shortTitle: string;
  title: string;
  description: string;
  points: string[];
};

const MODULES: TutorialModule[] = [
  {
    id: 1,
    tabTitle: "1. Nabigasyon",
    shortTitle: "Nabigasyon",
    title: "Paano Mag-ikot sa ALIS'TO",
    description:
      "Madali at mabilis gamitin ang ALIS'TO sa iyong cellphone o computer. Idinisenyo ito upang maging maginhawa para sa mga magsasaka.",
    points: [
      "Sa Cellphone: Matatagpuan ang mga pangunahing pindutan sa ibaba ng screen (Dashboard, Mag-ulat, Aking mga Ulat, Profile).",
      "Sa Computer: Gamitin ang menu sa itaas ng screen upang lumipat ng pahina.",
      "Maaari kang bumalik sa Dashboard anumang oras sa pamamagitan ng pagpindot sa logo ng ALIS'TO.",
    ],
  },
  {
    id: 2,
    tabTitle: "2. Pag-uulat",
    shortTitle: "Pag-uulat",
    title: "Mabilisang Pag-uulat ng Peste o Sakit",
    description:
      "Kapag may napansing peste o kakaibang sakit sa iyong tanim, i-ulat ito agad upang mabigyan ng maagang solusyon bago kumalat.",
    points: [
      "1. Piliin ang kategorya: Peste sa Pananim, Sakit sa Pananim, o Iba pang Banta.",
      "2. Kunan ng malinaw na litrato ang apektadong dahon, tangkay, o bunga.",
      "3. Pindutin ang 'Ipadala ang Ulat' upang direktang matanggap ng mga eksperto sa Batangas City.",
    ],
  },
  {
    id: 3,
    tabTitle: "3. Panahon at Abiso",
    shortTitle: "Panahon",
    title: "Lagay ng Panahon at mga Alerto",
    description:
      "Alamin ang kalagayan ng panahon sa iyong barangay at tumanggap ng mga napapanahong payo sa pagsasaka.",
    points: [
      "Real-time Weather: Tingnan ang temperatura, halumigmig (humidity), at bilis ng hangin sa iyong sakahan.",
      "Mga Abiso at Payo: Regular na naglalabas ang mga eksperto ng paalala kung kailan dapat mag-spray o magpatubig.",
      "Lokasyon ng Sakahan: Nakatutok ang mga ulat sa eksaktong barangay kung saan nakarehistro ang iyong sakahan.",
    ],
  },
  {
    id: 4,
    tabTitle: "4. Pagsubaybay",
    shortTitle: "Pagsubaybay",
    title: "Subaybayan ang Estado ng Iyong mga Ulat",
    description:
      "Hindi basta ipinapadala ang iyong ulat—masusubaybayan mo ang bawat hakbang ng aksyon ng tanggapan ng agrikultura.",
    points: [
      "Sinusuri: Kasalukuyang pinag-aaralan ng eksperto ang ipinadala mong litrato at impormasyon.",
      "May Tugon: Makakatanggap ka ng opisyal na payo kung anong gamot o paraan ang dapat gawin.",
      "Naresolba: Nakumpirma na ang tamang aksyon at ligtas na muli ang iyong sakahan.",
    ],
  },
];

export default function OnboardingStep3Tutorial({
  onBack,
  onNext,
}: OnboardingStep3TutorialProps) {
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);
  const currentModule = MODULES[activeModuleIndex];

  function handlePrev() {
    setActiveModuleIndex((i) => Math.max(i - 1, 0));
  }

  function handleNextModule() {
    if (activeModuleIndex < MODULES.length - 1) {
      setActiveModuleIndex((i) => i + 1);
    } else {
      onNext();
    }
  }

  return (
    <div className="rounded-[24px] border border-white/80 bg-alisto-surface p-4 shadow-[0_24px_80px_rgba(73,61,80,0.14)] sm:rounded-[28px] sm:p-6 md:p-8 lg:p-10">
      {/* step header */}
      <div className="mb-4 sm:mb-6">
        <h1 className="mt-2 font-display text-lg font-extrabold tracking-tight text-alisto-primary sm:text-2xl md:text-3xl">
          Alamin ang Mahahalagang Bahagi ng Sistema
        </h1>

        <p className="mt-1 text-xs leading-relaxed text-alisto-earth sm:text-sm">
          Piliin ang bawat aralin upang malaman kung paano mag-ulat, matingnan ang lagay ng panahon, at masubaybayan ang iyong sakahan.
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2.5">
        {MODULES.map((mod, idx) => {
          const isActive = idx === activeModuleIndex;

          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => setActiveModuleIndex(idx)}
              className={`flex items-center justify-center rounded-xl px-2 py-2 text-xs font-bold transition sm:px-3 sm:py-2.5 sm:text-sm md:py-3 ${isActive
                ? "bg-alisto-primary text-white shadow-md shadow-alisto-primary/20 ring-2 ring-alisto-primary/20"
                : "border border-alisto-stepper-line bg-white text-alisto-earth hover:bg-[#F4F1EA]"
                }`}
            >
              <span className="sm:hidden">{mod.id}. {mod.shortTitle}</span>
              <span className="hidden sm:inline">{mod.tabTitle}</span>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center md:gap-6 lg:gap-8">
        <div className="md:col-span-7">
          <h2 className="mt-2 font-display text-base font-bold text-alisto-primary sm:text-lg md:text-xl lg:text-2xl">
            {currentModule.title}
          </h2>

          <p className="mt-1.5 text-xs leading-relaxed text-alisto-earth sm:text-sm">
            {currentModule.description}
          </p>

          <div className="mt-3.5 space-y-2 sm:mt-4 sm:space-y-2.5">
            {currentModule.points.map((pt, i) => (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-alisto-surface-border bg-white/75 p-2.5 shadow-2xs sm:gap-3 sm:p-3"
              >
                <div className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-alisto-leaf text-white sm:h-5 sm:w-5">
                  <CheckCircle2 size={12} strokeWidth={2.5} />
                </div>
                <p className="min-w-0 text-xs leading-relaxed text-alisto-earth sm:text-sm">
                  {pt}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* temporaryy, will redo once the whole farmer stuff is done */}
        {/* right column: interactive visual preview mockup */}
        <div className="flex w-full justify-center md:col-span-5">
          <div className="w-full max-w-[320px] rounded-2xl border-2 border-alisto-surface-border bg-white p-3.5 shadow-md sm:max-w-[340px] sm:p-4">
            {/* visual preview 1: mobile navigation */}
            {activeModuleIndex === 0 && (
              <div className="space-y-2.5 sm:space-y-3">
                <div className="rounded-xl bg-alisto-pill-bg/70 p-2.5 text-center">
                  <p className="text-xs font-bold text-alisto-primary">
                    Pindutan sa Ilalim ng Cellphone
                  </p>
                  <p className="mt-0.5 text-[10px] text-alisto-earth">
                    Madaling maabot ng iyong hinlalaki
                  </p>
                </div>

                <div className="rounded-2xl border border-alisto-stepper-line bg-white p-1.5 shadow-sm sm:p-2">
                  <div className="grid grid-cols-4 gap-1 text-center">
                    <div className="flex flex-col items-center justify-center rounded-xl bg-alisto-pill-bg py-2 text-alisto-primary">
                      <House size={18} strokeWidth={2} />
                      <span className="mt-1 text-[8px] font-bold sm:text-[9px]">Home</span>
                    </div>
                    <div className="flex flex-col items-center justify-center py-2 text-alisto-muted">
                      <FilePlus2 size={18} strokeWidth={1.8} />
                      <span className="mt-1 text-[8px] font-semibold sm:text-[9px]">Mag-ulat</span>
                    </div>
                    <div className="flex flex-col items-center justify-center py-2 text-alisto-muted">
                      <ClipboardList size={18} strokeWidth={1.8} />
                      <span className="mt-1 text-[8px] font-semibold sm:text-[9px]">Mga Ulat</span>
                    </div>
                    <div className="flex flex-col items-center justify-center py-2 text-alisto-muted">
                      <UserRound size={18} strokeWidth={1.8} />
                      <span className="mt-1 text-[8px] font-semibold sm:text-[9px]">Profile</span>
                    </div>
                  </div>
                </div>

                <p className="text-center text-[10px] font-medium text-alisto-muted sm:text-[11px]">
                  I-tap lamang ang icon kung saan mo nais pumunta.
                </p>
              </div>
            )}

            {/* visual preview 2: pest and disease reporting */}
            {activeModuleIndex === 1 && (
              <div className="space-y-2.5 sm:space-y-3">
                <div className="rounded-2xl bg-[#603D59] p-3 text-white shadow-md sm:p-4">
                  <div className="flex items-center gap-2.5 border-b border-white/20 pb-2 sm:gap-3 sm:pb-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 sm:h-9 sm:w-9">
                      <FilePlus2 size={18} />
                    </div>
                    <div>
                      <p className="text-xs font-bold leading-tight sm:text-sm">
                        Mag-ulat ng Peste o Sakit
                      </p>
                      <p className="text-[10px] text-white/80">
                        Ipaalam agad sa eksperto
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center text-[10px]">
                    <div className="rounded-lg bg-white/10 p-1.5">
                      <Bug size={14} className="mx-auto mb-1 text-[#FFF1D3]" />
                      <span>Peste</span>
                    </div>
                    <div className="rounded-lg bg-white/10 p-1.5">
                      <Leaf size={14} className="mx-auto mb-1 text-[#C9DEA9]" />
                      <span>Sakit</span>
                    </div>
                    <div className="rounded-lg bg-white/10 p-1.5">
                      <TriangleAlert size={14} className="mx-auto mb-1 text-[#FFC107]" />
                      <span>Iba pa</span>
                    </div>
                  </div>

                  <div className="mt-2.5 rounded-full bg-[#FFF1D3] py-1.5 text-center text-[11px] font-bold text-alisto-primary sm:mt-3 sm:py-2 sm:text-xs">
                    + Gumawa ng Ulat
                  </div>
                </div>

                <p className="text-center text-[10px] font-medium text-alisto-muted sm:text-[11px]">
                  Mag-upload ng litrato at ipadala sa ilang tapik lang.
                </p>
              </div>
            )}

            {/* visual preview 3: weather and farming advisories */}
            {activeModuleIndex === 2 && (
              <div className="space-y-2.5 sm:space-y-3">
                <div className="rounded-2xl border border-alisto-surface-border bg-[#FFF9F0] p-3 shadow-xs sm:p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-alisto-primary">
                      Lagay ng Panahon
                    </span>
                    <CloudSun size={18} className="text-[#D9A23E]" />
                  </div>

                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-extrabold text-alisto-primary sm:text-3xl">
                      30°C
                    </span>
                    <span className="text-xs text-alisto-earth">Bahagyang Maulap</span>
                  </div>

                  <div className="mt-1.5 flex gap-2.5 text-[10px] text-alisto-muted sm:gap-3">
                    <span>💧 Halumigmig: 76%</span>
                    <span>💨 Hangin: 12 km/h</span>
                  </div>
                </div>

                <div className="rounded-xl border-l-4 border-alisto-leaf bg-[#EBF2DD] p-2.5 text-xs">
                  <p className="font-bold text-alisto-primary">
                    Payo sa Pagsasaka
                  </p>
                  <p className="mt-0.5 text-[10px] text-alisto-earth sm:text-[11px]">
                    Mainam ang sikat ng araw ngayon para sa pagsasabog ng pataba.
                  </p>
                </div>
              </div>
            )}

            {/* visual preview 4: report status tracking */}
            {activeModuleIndex === 3 && (
              <div className="space-y-2 sm:space-y-2.5">
                <div className="rounded-xl border border-alisto-surface-border bg-[#F7F5F0] p-2.5 sm:p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold text-alisto-primary">
                      Ulat: Peste sa Palay
                    </span>
                    <span className="shrink-0 rounded-full bg-[#FFF0D5] px-2 py-0.5 text-[10px] font-bold text-[#B3681E]">
                      Sinusuri
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-alisto-earth">
                    Ipinadala kanina • Brgy. Balagtas
                  </p>
                </div>

                <div className="rounded-xl border border-alisto-surface-border bg-[#F7F5F0] p-2.5 sm:p-3">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-bold text-alisto-primary">
                      Ulat: Sakit sa Dahon
                    </span>
                    <span className="shrink-0 rounded-full bg-[#E3EDD7] px-2 py-0.5 text-[10px] font-bold text-alisto-leaf">
                      May Tugon
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-alisto-earth">
                    May payong ibinigay ang eksperto.
                  </p>
                </div>

                <p className="text-center text-[10px] font-medium text-alisto-muted sm:text-[11px]">
                  Makatatanggap ka ng abiso sa bawat update.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* slide navigation pagination dots */}
      <div className="mt-5 flex items-center justify-center gap-1.5 sm:mt-6">
        {MODULES.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActiveModuleIndex(i)}
            aria-label={`pumunta sa aralin ${i + 1}`}
            className={`h-2 rounded-full transition-all ${i === activeModuleIndex
              ? "w-7 bg-alisto-primary"
              : "w-2 bg-alisto-stepper-line hover:bg-alisto-primary/40"
              }`}
          />
        ))}
      </div>

      {/* bottom action navigation buttons */}
      <div className="mt-5 border-t border-alisto-surface-border pt-4 sm:mt-6 sm:pt-5">
        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-alisto-earth transition hover:bg-[#F4F1EA] sm:w-auto sm:py-3 sm:text-sm"
          >
            <ArrowLeft size={16} />
            <span>Bumalik sa Hakbang 2</span>
          </button>

          <div className="flex w-full items-center gap-2 sm:w-auto">
            {activeModuleIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-alisto-stepper-line bg-white px-3 py-2.5 text-xs font-semibold text-alisto-primary hover:bg-[#F4F1EA] sm:flex-none sm:px-4 sm:py-3 sm:text-sm"
              >
                <ChevronLeft size={16} />
                <span>Nauna</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNextModule}
              className={`w-full flex-1 sm:w-auto sm:flex-none sm:min-w-[190px] ${submitClass} py-2.5 text-xs shadow-md sm:py-3 sm:text-sm`}
            >
              {activeModuleIndex < MODULES.length - 1 ? (
                <>
                  <span>Susunod na Aral</span>
                  <ChevronRight size={17} />
                </>
              ) : (
                <>
                  <span>Tumuloy sa Hakbang 4</span>
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
