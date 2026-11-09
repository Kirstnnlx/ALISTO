import { useState } from "react";
import { LocateFixed, MapPinned, Check } from "lucide-react";

export type Coords = { latitude: number; longitude: number } | null;

export default function GpsPicker({
  value,
  onChange,
}: {
  value: Coords;
  onChange: (c: Coords) => void;
}) {
  const [isLocating, setIsLocating] = useState(false);
  const [error, setError] = useState("");

  function locate() {
    if (!navigator.geolocation) {
      setError("Hindi sinusuportahan ng iyong device ang GPS.");
      return;
    }
    setIsLocating(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        setIsLocating(false);
      },
      () => {
        setError("Hindi makuha ang lokasyon. Piliin na lang ang barangay.");
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div className="rounded-xl border border-[#D5C9B8] bg-[#F0EEE7] p-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#493D50]/10 text-[#493D50]">
          <LocateFixed size={21} />
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-[#493D50]">Ilagay ang Pin ng Iyong Sakahan</p>
          <p className="mt-0.5 text-xs text-[#665B49]">
            Opsyonal. Mas tumpak na babala kung alam namin ang eksaktong lugar.
          </p>
        </div>
        <span className="rounded-full bg-[#A2A77B]/25 px-3 py-1 text-[10px] font-semibold text-[#665B49]">
          Opsyonal
        </span>
      </div>

      {value ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-white px-4 py-2.5 text-sm text-[#493D50]">
          <span className="flex items-center gap-2">
            <Check size={17} className="text-[#26824F]" />
            Nakuha na ({value.latitude.toFixed(4)}, {value.longitude.toFixed(4)})
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-xs font-semibold underline"
          >
            Alisin
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={locate}
          disabled={isLocating}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-[#665B49] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#493D50] disabled:opacity-60"
        >
          <MapPinned size={17} />
          {isLocating ? "Kinukuha ang lokasyon..." : "Gamitin ang GPS Location"}
        </button>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#991B1B]">
          {error}
        </p>
      )}
    </div>
  );
}