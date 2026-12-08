
type FarmerDashboardStatusProps = {
  type: "loading" | "error" | "empty";
  onRetry?: () => void;
};

export default function FarmerDashboardStatus({
  type,
  onRetry,
}: FarmerDashboardStatusProps) {
  if (type === "loading") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-gray-200 border-t-[#28794D]"
          />

          <div>
            <p className="font-medium text-[#493D50]">
              Kinukuha ang impormasyon...
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Sandali lang habang inihahanda ang iyong dashboard.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (type === "error") {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-white p-6 shadow-sm"
      >
        <h2 className="font-semibold text-[#493D50]">
          Hindi ma-load ang iyong impormasyon.
        </h2>

        <p className="mt-2 text-sm text-gray-600">
          Pakisubukang muli. Kung magpapatuloy ang problema,
          bumalik sa ibang pagkakataon.
        </p>

        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-lg bg-[#28794D] px-4 py-2 text-sm font-semibold text-white hover:bg-green-800"
          >
            Subukang muli
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
    >
      <h2 className="font-semibold text-[#493D50]">
        Wala pang impormasyon
      </h2>

      <p className="mt-2 text-sm text-gray-600">
        Hindi pa available ang ilang detalye ng iyong sakahan.
      </p>
    </div>
  );
}
