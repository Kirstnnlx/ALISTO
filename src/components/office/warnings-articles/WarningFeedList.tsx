import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { OcvasBulletin } from "../../../lib/services/office/bulletins";
import WarningCard from "./WarningCard";

interface WarningFeedListProps {
  bulletins: OcvasBulletin[];
  loading: boolean;
  busyBulletinId: string | null;
  onEdit: (bulletin: OcvasBulletin) => void;
  onArchive: (bulletin: OcvasBulletin) => void;
}

type FeedTab = "all" | "early_warning" | "reference_article" | "archived";

export default function WarningFeedList({
  bulletins,
  loading,
  busyBulletinId,
  onEdit,
  onArchive,
}: WarningFeedListProps) {
  const [activeTab, setActiveTab] = useState<FeedTab>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bulletins.filter((item) => {
      if (activeTab === "archived") {
        if (item.lifecycle !== "archived" && item.lifecycle !== "expired") {
          return false;
        }
      } else {
        if (item.lifecycle === "archived") return false;
        if (activeTab !== "all" && item.bulletin_type !== activeTab) {
          return false;
        }
      }

      if (q) {
        const hay =
          `${item.reference_code} ${item.title} ${item.content} ${item.target_barangays.join(" ")} ${item.issued_by_name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [bulletins, activeTab, search]);

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-alisto-surface-border bg-white p-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "Active Feed" },
              { id: "early_warning", label: "Early Warnings" },
              { id: "reference_article", label: "Reference Articles" },
              { id: "archived", label: "Expired / Archived" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-alisto-primary text-white"
                  : "bg-alisto-bubble-bg text-alisto-muted hover:text-alisto-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative min-w-56 flex-1 sm:max-w-xs">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-alisto-muted"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference code, barangay, crop..."
            className="w-full rounded-xl border border-alisto-surface-border bg-alisto-bubble-bg py-1.5 pr-3 pl-8 text-xs text-alisto-primary placeholder:text-alisto-muted focus:border-alisto-primary focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-alisto-surface-border bg-white p-8 text-center text-xs font-semibold text-alisto-muted">
          Loading OCVAS advisories and articles...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-alisto-surface-border bg-white/70 p-8 text-center">
          <p className="text-sm font-bold text-alisto-primary">
            No bulletins match this filter
          </p>
          <p className="mt-1 text-xs text-alisto-muted">
            Publish an Early Warning from an active outbreak zone or draft a
            proactive Reference Article on the left.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((bulletin) => (
            <WarningCard
              key={bulletin.id}
              bulletin={bulletin}
              isBusy={busyBulletinId === bulletin.id}
              onEdit={onEdit}
              onArchive={onArchive}
            />
          ))}
        </div>
      )}
    </div>
  );
}