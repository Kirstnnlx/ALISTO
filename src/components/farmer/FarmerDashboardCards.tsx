
type FarmerDashboardCardsProps = {
  barangay: string | null;
};

type DashboardCard = {
  title: string;
  description: string;
  status?: string;
  note?: string;
};

export default function FarmerDashboardCards({
  barangay,
}: FarmerDashboardCardsProps) {
  const locationText = barangay?.trim()
    ? barangay
    : "Wala pang nakarehistrong lokasyon.";

  const dashboardCards: DashboardCard[] = [
    {
      title: "Aking Pananim",
      description: "Wala pang nakarehistrong pananim.",
    },
    {
      title: "Lokasyon",
      description: locationText,
    },
    {
      title: "Kalagayan ng Pananim",
      description: "Hindi pa matukoy ang kalagayan ng pananim.",
      status: "Wala pang datos",
      note: "Magkakaroon ng impormasyon kapag available na ang monitoring data.",
    },
    {
      title: "Mga Banta sa Paligid",
      description: "Wala pang available na impormasyon tungkol sa mga banta.",
      status: "Wala pang datos",
      note: "Hindi ito nangangahulugang walang panganib sa inyong lugar.",
    },
  ];

  return (
    <section
      aria-label="Pangkalahatang impormasyon ng sakahan"
      className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      {dashboardCards.map((card) => (
        <article
          key={card.title}
          className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="text-base font-semibold text-[#493D50]">
              {card.title}
            </h2>

            {card.status && (
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                {card.status}
              </span>
            )}
          </div>

          <p className="mt-3 text-sm text-gray-600">
            {card.description}
          </p>

          {card.note && (
            <p className="mt-3 text-xs leading-relaxed text-gray-500">
              {card.note}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
