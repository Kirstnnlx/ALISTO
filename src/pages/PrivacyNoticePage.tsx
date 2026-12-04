import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import AlistoLogo from "../components/AlistoLogo";

const privacySections = [
  {
    title: "Pahayag sa Privacy",
    paragraphs: [
      "Kinikilala ng ALIS'TO ang kahalagahan ng pagprotekta sa personal na impormasyon ng bawat magsasaka. Ang pagproseso ng personal na datos ay dapat sumunod sa Republic Act No. 10173, o Data Privacy Act of 2012, at sa mga prinsipyo ng transparency, legitimate purpose, at proportionality.",
    ],
  },
  {
    title: "Pagkolekta at Paggamit ng Impormasyon",
    paragraphs: [
      "Kinokolekta ng ALIS'TO ang iyong buong pangalan, email address, numero ng cellphone, barangay, lokasyon ng sakahan, mga uri ng pananim, at mga detalye at larawang inilakip sa iyong mga ulat.",
      "Ginagamit ang mga impormasyong ito para sa pamamahala ng iyong account, pagtanggap at pagsusuri ng mga ulat, pagsubaybay sa mga banta sa agrikultura, pagtatakda ng pagbisita ng eksperto, at pagbibigay ng kaukulang tulong at mga abiso.",
    ],
  },
  {
    title: "Pagbabahagi at Seguridad ng Datos",
    paragraphs: [
      "Maaaring ma-access ang kinakailangang impormasyon ng mga awtorisadong kawani ng tanggapan ng agrikultura at mga eksperto na may tungkulin sa pag-asikaso ng iyong mga ulat.",
      "Maaari ring maproseso ang impormasyon sa pamamagitan ng mga panlabas na serbisyong ginagamit para sa authentication, pag-iimbak ng datos, pagsusuri ng ulat, mapa, at iba pang teknikal na bahagi ng sistema. Gumagamit ang ALIS'TO ng mga kontrol sa pag-access upang makatulong na maprotektahan ang iyong personal na impormasyon.",
    ],
  },
  {
    title: "Pag-iingat ng Impormasyon",
    paragraphs: [
      "Ang personal na impormasyon at mga tala ng ulat ay dapat panatilihin lamang ayon sa kinakailangang layunin ng pagproseso at sa mga naaangkop na patakaran sa pag-iingat at pagtanggal ng datos.",
    ],
  },
  {
    title: "Iyong mga Karapatan",
    paragraphs: [
      "Alinsunod sa Data Privacy Act of 2012, may karapatan kang malaman kung paano ginagamit ang iyong personal na impormasyon, humiling ng access at pagwawasto, tumutol sa pagproseso, humiling ng pagbura o pagharang sa paggamit nito kung naaangkop, humiling ng kopya ng iyong datos, at maghain ng reklamo tungkol sa paglabag sa iyong privacy.",
    ],
  },
  {
    title: "Pakikipag-ugnayan",
    paragraphs: [
      "Para sa mga katanungan, kahilingan, o reklamo tungkol sa pagproseso ng iyong personal na impormasyon, makipag-ugnayan sa tanggapan ng agrikultura o sa itinalagang kinatawan para sa proteksyon ng datos.",
    ],
  },
];

export default function PrivacyNoticePage() {
  const navigate = useNavigate();

  function handleBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate("/login", { replace: true });
    }
  }

  return (
    <div className="privacy-page min-h-screen bg-[#F1EEEA] text-[#302D32]">
      {/* =========================================
          PAGE AND PRINT STYLES
      ========================================= */}

      <style>{`
        .privacy-document {
          font-family: "DM Sans", Arial, sans-serif;
        }

        .privacy-body-text {
          font-size: 13px;
          line-height: 1.65;
          color: #363330;
        }

        @media (min-width: 640px) {
          .privacy-body-text {
            font-size: 14px;
            line-height: 1.65;
          }
        }

        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }

          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }

          .privacy-page {
            min-height: 0 !important;
            background: white !important;
            padding: 0 !important;
          }

          .privacy-controls {
            display: none !important;
          }

          .privacy-main {
            padding: 0 !important;
            margin: 0 !important;
            max-width: none !important;
          }

          .privacy-document {
            width: 210mm !important;
            max-width: none !important;
            margin: 0 !important;
            border: none !important;
            box-shadow: none !important;
            border-radius: 0 !important;
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          .privacy-content {
            padding: 7mm 15mm !important;
          }

          .privacy-body-text {
            font-size: 10pt !important;
            line-height: 1.4 !important;
          }

          .privacy-section {
            margin-top: 3mm !important;
            break-inside: avoid;
          }

          .privacy-section-title {
            font-size: 11pt !important;
          }

          .privacy-decoration {
            height: 10mm !important;
          }
        }
      `}</style>

      <main
        className="
          privacy-main mx-auto
          max-w-[850px]
          px-3 pb-8 pt-4
          sm:px-6 sm:pb-12 sm:pt-7
        "
      >
        {/* =========================================
            BACK BUTTON
        ========================================= */}

        <div className="privacy-controls mb-4 flex items-center">
          <button
            type="button"
            onClick={handleBack}
            className="
              inline-flex min-h-10
              cursor-pointer items-center
              justify-center gap-2
              rounded-full
              border border-[#CBBFB2]
              bg-white
              px-4 py-2
              text-[#493D50]
              transition-colors duration-200
              hover:bg-[#E9E0D8]
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#493D50]
            "
            style={{
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
            Bumalik
          </button>
        </div>

        {/* =========================================
            PRIVACY DOCUMENT
        ========================================= */}

        <article
          aria-labelledby="privacy-title"
          className="
            privacy-document
            relative mx-auto
            overflow-hidden
            border border-[#D8D0C7]
            bg-white
            shadow-[0_8px_32px_rgba(73,61,80,0.08)]
          "
        >
          {/* =====================================
              TOP GEOMETRIC DECORATION
          ===================================== */}

          <svg
            viewBox="0 0 800 55"
            preserveAspectRatio="none"
            className="privacy-decoration block h-8 w-full sm:h-12"
            aria-hidden="true"
          >
            {/* Main fig border */}

            <path d="M0 0H800V16H115L73 55H0Z" fill="#493D50" />

            {/* Terracotta accent */}

            <path d="M125 22H565L534 49H96Z" fill="#A66F66" />

            {/* Earth brown accent */}

            <path d="M580 22H800V49H549Z" fill="#79634B" />
          </svg>

          {/* =====================================
              DOCUMENT CONTENT
          ===================================== */}

          <div
            className="
              privacy-content
              px-5 pb-7 pt-5
              sm:px-12 sm:pb-9 sm:pt-7
              lg:px-16
            "
          >
            {/* ===================================
                OFFICIAL DOCUMENT HEADER
            =================================== */}

            <header className="text-center">
              {/* OCVAS AND ALIS'TO LOGOS */}

              <div className="flex items-center justify-center gap-3 sm:gap-4">
                {/* OCVAS */}

                <div
                  className="
                    relative flex
                    h-14 w-[65px]
                    shrink-0
                    items-center justify-center
                    overflow-hidden
                    sm:h-16 sm:w-[75px]
                  "
                >
                  <img
                    src="/images/office/OCVAS-logo.png"
                    alt="Office of the City Veterinary and Agricultural Services"
                    className="
                      absolute left-1/2 top-1/2
                      w-[108px] max-w-none
                      -translate-x-1/2
                      -translate-y-1/2
                      object-contain
                      sm:w-[124px]
                    "
                  />
                </div>

                {/* Logo divider */}

                <div
                  aria-hidden="true"
                  className="h-10 w-px shrink-0 bg-[#C5B3A2]"
                />

                {/* ALIS'TO */}

                <AlistoLogo width={175} className="w-[150px] sm:w-[180px]" />
              </div>

              {/* Document title */}

              <h1
                id="privacy-title"
                className="
                  mt-3
                  font-display
                  text-[25px]
                  font-extrabold
                  leading-tight
                  tracking-[0.025em]
                  text-[#302D32]
                  sm:text-[32px]
                "
              >
                PRIVACY NOTICE
              </h1>

              <p
                className="
                  mt-1
                  text-[12px]
                  font-medium
                  text-[#594A3C]
                  sm:text-[14px]
                "
              >
                Patakaran sa Pagkapribado ng Datos
              </p>

              <p
                className="
                  mt-1.5
                  text-[10px]
                  leading-relaxed
                  text-[#795D44]
                  sm:text-[11.5px]
                "
              >
                Republic Act No. 10173 — Data Privacy Act of 2012
              </p>
            </header>

            {/* ===================================
                HEADER DIVIDER
            =================================== */}

            <div className="mb-5 mt-5 h-px w-full bg-[#C9B9A8] sm:mb-6 sm:mt-6" />

            {/* ===================================
                PRIVACY NOTICE SECTIONS
            =================================== */}

            <div>
              {privacySections.map((section) => (
                <section
                  key={section.title}
                  className="privacy-section mt-4 first:mt-0"
                >
                  {/* Section heading */}

                  <h2
                    className="
                      privacy-section-title
                      mb-1.5
                      text-[14px]
                      font-bold
                      leading-snug
                      text-[#302D32]
                      sm:text-[16px]
                    "
                  >
                    {section.title}
                  </h2>

                  {/* Section paragraphs */}

                  <div className="space-y-2">
                    {section.paragraphs.map((paragraph, index) => (
                      <p
                        key={index}
                        className="privacy-body-text text-left sm:text-justify"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            {/* ===================================
                DOCUMENT FOOTER
            =================================== */}

            <footer
              className="
                mt-6
                border-t border-[#C9B9A8]
                pt-4
                text-center
              "
            >
              <p
                className="
                  text-[11px]
                  font-bold
                  uppercase
                  tracking-[0.08em]
                  text-[#665B49]
                "
              >
                ALIS'TO
              </p>

              <p
                className="
                  mt-1
                  text-[10.5px]
                  leading-relaxed
                  text-[#665B49]
                  sm:text-[11.5px]
                "
              >
                Para sa mga magsasaka ng Lungsod ng Batangas
              </p>
            </footer>
          </div>

          {/* =====================================
              BOTTOM GEOMETRIC DECORATION
          ===================================== */}

          <svg
            viewBox="0 0 800 55"
            preserveAspectRatio="none"
            className="privacy-decoration block h-8 w-full sm:h-12"
            aria-hidden="true"
          >
            {/* Earth brown accent */}

            <path d="M0 6H520L489 33H0Z" fill="#79634B" />

            {/* Terracotta accent */}

            <path d="M535 6H704L675 33H504Z" fill="#A66F66" />

            {/* Main fig border */}

            <path d="M0 39H685L727 0H800V55H0Z" fill="#493D50" />
          </svg>
        </article>

        {/* =========================================
            EXTERNAL PAGE FOOTER
        ========================================= */}

        <footer className="privacy-controls mt-5 text-center">
          <p className="text-[11px] leading-relaxed text-[#665B49]">
            © {new Date().getFullYear()} ALIS'TO. Lahat ng karapatan ay
            nakalaan.
          </p>
        </footer>
      </main>
    </div>
  );
}
