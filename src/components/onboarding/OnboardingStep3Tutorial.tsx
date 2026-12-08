import { useState } from "react";

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FilePlus2,
  Menu,
  ImageOff,
} from "lucide-react";

type OnboardingStep3TutorialProps = {
  onBack: () => void;
  onNext: () => void;
};

/* =========================================
   TUTORIAL LESSONS
========================================= */

const MODULES = [
  {
    id: 1,
    tabTitle: "Menu",
    title: "Gamitin ang Menu",
    description: "Madaling lumipat sa iba't ibang bahagi ng ALIS'TO.",
    image: "/images/tutorials/navigation.png",
    imageAlt: "Mga pangunahing pindutan sa menu ng ALIS'TO",
    points: [
      "Hanapin ang menu sa ibaba ng screen.",
      "Pindutin ang pahinang gusto mong buksan.",
    ],
    Icon: Menu,
  },
  {
    id: 2,
    tabTitle: "Pag-uulat",
    title: "Mag-ulat ng Problema",
    description:
      "Ipaalam sa tanggapan ng agrikultura ang problema sa iyong sakahan.",
    image: "/images/tutorials/reporting.png",
    imageAlt: "Pahina ng pag-uulat ng problema sa sakahan",
    points: [
      "Piliin ang problema at uri ng tulong na kailangan.",
      "Ilagay ang detalye at magdagdag ng larawan.",
      "Suriin at ipadala ang iyong ulat.",
    ],
    Icon: FilePlus2,
  },
  {
    id: 3,
    tabTitle: "Mga Ulat",
    title: "Subaybayan ang Iyong Ulat",
    description: "Alamin ang progreso at mga update sa iyong ipinadalang ulat.",
    image: "/images/tutorials/reports.png",
    imageAlt: "Listahan at katayuan ng mga ulat sa ALIS'TO",
    points: [
      "Buksan ang Aking mga Ulat.",
      "Piliin ang ulat para makita ang detalye at progreso nito.",
    ],
    Icon: ClipboardList,
  },
  {
    id: 4,
    tabTitle: "Mga Abiso",
    title: "Basahin ang mga Abiso",
    description: "Alamin ang mga bagong paalala at babala mula sa OCVAS.",
    image: "/images/tutorials/advisories.png",
    imageAlt: "Mga abiso para sa sakahan mula sa OCVAS",
    points: [
      "Hanapin ang Mga Abiso sa Home.",
      'Pindutin ang "Basahin ang buo" para sa detalye.',
    ],
    Icon: Bell,
  },
];

/* =========================================
   TUTORIAL SCREENSHOT

   Maintains original image proportions.
========================================= */

function TutorialScreenshot({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#D8CCC0] bg-white p-5 text-center">
        <ImageOff
          size={28}
          strokeWidth={1.5}
          className="text-alisto-muted"
          aria-hidden="true"
        />

        <p className="text-[12px] text-alisto-muted">
          Hindi maipakita ang larawan.
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center justify-center">
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="h-auto max-h-[480px] w-auto max-w-full rounded-[10px] object-contain"
      />
    </div>
  );
}

/* =========================================
   ONBOARDING STEP 3 — TUTORIAL
========================================= */

export default function OnboardingStep3Tutorial({
  onBack,
  onNext,
}: OnboardingStep3TutorialProps) {
  const [activeModuleIndex, setActiveModuleIndex] = useState(0);

  const currentModule = MODULES[activeModuleIndex];

  const isFirstModule = activeModuleIndex === 0;

  const isLastModule = activeModuleIndex === MODULES.length - 1;

  /* =========================================
     LESSON NAVIGATION
  ========================================= */

  function handlePrev() {
    setActiveModuleIndex((index) => Math.max(index - 1, 0));
  }

  function handleNextModule() {
    if (isLastModule) {
      onNext();
    } else {
      setActiveModuleIndex((index) => index + 1);
    }
  }

  return (
    <div className="overflow-hidden rounded-[20px] border border-[#E5D9CE] bg-white shadow-[0_8px_30px_rgba(73,61,80,0.07)]">
      {/* =====================================
          TUTORIAL HEADER
      ===================================== */}

      <header className="px-5 pb-5 pt-6 sm:px-8 sm:pt-7 lg:px-10">
        <h1 className="font-display text-[clamp(24px,5.5vw,34px)] font-extrabold leading-tight tracking-tight text-alisto-primary">
          Paano Gamitin ang ALIS'TO
        </h1>

        <p className="mt-2 text-[13px] leading-relaxed text-alisto-earth sm:text-[14px]">
          Apat na simpleng gabay para makapagsimula.
        </p>

        {/* ===================================
            LESSON PROGRESS
        =================================== */}

        <div className="mt-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-alisto-earth">
              Aralin {activeModuleIndex + 1} sa {MODULES.length}
            </span>

            <span className="text-[12px] font-semibold text-alisto-leaf">
              {activeModuleIndex + 1}/{MODULES.length}
            </span>
          </div>

          <div className="flex gap-1.5">
            {MODULES.map((module, index) => (
              <div
                key={module.id}
                aria-hidden="true"
                className={`h-[5px] flex-1 rounded-full transition-colors duration-200 ${
                  index <= activeModuleIndex ? "bg-alisto-leaf" : "bg-[#E9E2DA]"
                }`}
              />
            ))}
          </div>
        </div>

        {/* ===================================
            LESSON TABS
        =================================== */}

        <nav
          aria-label="Mga Aralin"
          className="mt-5 grid grid-cols-4 gap-1.5 sm:gap-3"
        >
          {MODULES.map((module, index) => {
            const Icon = module.Icon;

            const isActive = index === activeModuleIndex;

            return (
              <button
                key={module.id}
                type="button"
                onClick={() => setActiveModuleIndex(index)}
                aria-current={isActive ? "step" : undefined}
                className={`flex min-h-[64px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-[10px] border px-1 py-2.5 transition-colors sm:flex-row sm:gap-2 sm:px-3 ${
                  isActive
                    ? "border-alisto-primary bg-alisto-primary text-white"
                    : "border-[#E5DED6] bg-[#FAF8F5] text-alisto-earth hover:border-[#C9B9A3] hover:bg-[#F3EFEA]"
                }`}
              >
                <Icon size={19} strokeWidth={1.8} aria-hidden="true" />

                <span className="text-center text-[10px] font-semibold leading-tight sm:text-[13px]">
                  {module.tabTitle}
                </span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* =====================================
          CURRENT LESSON
      ===================================== */}

      <section
        aria-labelledby="tutorial-lesson-title"
        className="border-t border-[#EDE5DE] px-5 py-5 sm:px-8 sm:py-7 lg:px-10"
      >
        <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-2 md:gap-8">
          {/* =================================
              ACTUAL WEBSITE SCREENSHOT
          ================================= */}

          <div className="min-w-0">
            <figure className="overflow-hidden rounded-[14px] border border-[#E9E2DA] bg-[#FAF8F5] p-3 sm:p-4">
              <TutorialScreenshot
                key={currentModule.id}
                src={currentModule.image}
                alt={currentModule.imageAlt}
              />

              <figcaption className="mt-3 text-center text-[10px] font-medium text-alisto-muted sm:text-[11px]">
                Halimbawa ng pahina sa ALIS'TO
              </figcaption>
            </figure>
          </div>

          {/* =================================
              LESSON INSTRUCTIONS
          ================================= */}

          <div className="min-w-0">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-alisto-terracotta-dark">
              Aralin {currentModule.id}
            </p>

            <h2
              id="tutorial-lesson-title"
              className="font-display text-[21px] font-extrabold leading-tight tracking-tight text-alisto-primary sm:text-[25px]"
            >
              {currentModule.title}
            </h2>

            <p className="mt-2 text-[13px] leading-relaxed text-alisto-earth sm:text-[14px]">
              {currentModule.description}
            </p>

            {/* =================================
                NUMBERED INSTRUCTIONS

                Brighter terracotta circles
                with white numbers.
            ================================= */}

            <ol className="mt-5 space-y-3">
              {currentModule.points.map((point, index) => (
                <li key={point} className="flex items-start gap-3">
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#B7654C] bg-[#C8795F] font-display text-[13px] font-bold text-white"
                  >
                    {index + 1}
                  </span>

                  <p className="min-w-0 pt-1 text-[13px] leading-relaxed text-alisto-primary sm:text-[14px]">
                    {point}
                  </p>
                </li>
              ))}
            </ol>

            {/* =================================
                REPORTING REMINDER

                White background
                Green outline
                No leaf icon
            ================================= */}

            {activeModuleIndex === 1 && (
              <div className="mt-5 rounded-[9px] border border-alisto-leaf bg-white px-3.5 py-3">
                <p className="text-[12px] font-medium leading-relaxed text-alisto-green sm:text-[13px]">
                  Puwede kang mag-ulat kahit hindi mo pa alam ang sanhi ng
                  problema.
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ===================================
            LESSON PAGINATION
        =================================== */}

        <div className="mt-6 flex items-center justify-center gap-1.5">
          {MODULES.map((module, index) => (
            <button
              key={module.id}
              type="button"
              onClick={() => setActiveModuleIndex(index)}
              aria-label={`Pumunta sa aralin ${index + 1}`}
              aria-current={index === activeModuleIndex ? "step" : undefined}
              className="flex h-7 items-center justify-center px-0.5"
            >
              <span
                className={`h-2 rounded-full transition-all duration-200 ${
                  index === activeModuleIndex
                    ? "w-7 bg-alisto-primary"
                    : "w-2 bg-[#D8CCC0]"
                }`}
              />
            </button>
          ))}
        </div>
      </section>

      {/* =====================================
          BOTTOM NAVIGATION
      ===================================== */}

      <footer className="border-t border-[#EDE5DE] px-5 py-4 sm:px-8 sm:py-5 lg:px-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Return to Step 2 */}

          <button
            type="button"
            onClick={onBack}
            className="order-2 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[9px] px-3 py-2 text-[13px] font-semibold text-alisto-earth transition-colors hover:bg-[#F7F3EE] sm:order-1"
          >
            <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
            Bumalik sa Sakahan
          </button>

          {/* Previous and next lessons */}

          <div className="order-1 flex w-full items-center gap-2.5 sm:order-2 sm:w-auto">
            {!isFirstModule && (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-[#D8CCC0] bg-white px-3.5 py-3 text-[13px] font-semibold text-alisto-primary transition-colors hover:bg-[#F7F3EE]"
              >
                <ChevronLeft size={16} aria-hidden="true" />
                Nauna
              </button>
            )}

            <button
              type="button"
              onClick={handleNextModule}
              className="group inline-flex min-h-[48px] min-w-0 flex-1 items-center justify-center gap-2 rounded-[10px] bg-alisto-primary px-4 py-3 text-[13px] font-bold text-white transition-colors hover:bg-alisto-plum active:scale-[0.99] sm:min-w-[200px]"
            >
              {isLastModule ? "Magpatuloy" : "Susunod na Aralin"}

              {isLastModule ? (
                <ArrowRight size={17} aria-hidden="true" />
              ) : (
                <ChevronRight size={17} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
