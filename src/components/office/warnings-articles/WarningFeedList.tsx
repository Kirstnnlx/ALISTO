import { useMemo, useState } from "react";
import { Search, Loader2, FileText } from "lucide-react";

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

const FEED_TABS = [
  {
    id: "all",
    label: "Active Feed",
    activeClass: "border-[var(--office-text)] text-[color:var(--office-text)]",
  },
  {
    id: "early_warning",
    label: "Early Warnings",
    activeClass: "border-[#A54B43] text-[color:var(--office-danger)]",
  },
  {
    id: "reference_article",
    label: "Reference Articles",
    activeClass: "border-[#30755D] text-[color:var(--office-success)]",
  },
  {
    id: "archived",
    label: "Expired / Archived",
    activeClass: "border-[#647680] text-[color:var(--office-text)]",
  },
] as const;

export default function WarningFeedList({
  bulletins,
  loading,
  busyBulletinId,
  onEdit,
  onArchive,
}: WarningFeedListProps) {
  const [activeTab, setActiveTab] = useState<FeedTab>("all");

  const [search, setSearch] = useState("");

  /* =========================================
     EXISTING FILTER AND SEARCH LOGIC
  ========================================= */

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return bulletins.filter((item) => {
      if (activeTab === "archived") {
        if (item.lifecycle !== "archived" && item.lifecycle !== "expired") {
          return false;
        }
      } else {
        if (item.lifecycle === "archived") {
          return false;
        }

        if (activeTab !== "all" && item.bulletin_type !== activeTab) {
          return false;
        }
      }

      if (q) {
        const hay =
          `${item.reference_code} ${item.title} ${item.content} ${item.target_barangays.join(" ")} ${item.issued_by_name}`.toLowerCase();

        if (!hay.includes(q)) {
          return false;
        }
      }

      return true;
    });
  }, [bulletins, activeTab, search]);

  return (
    <div className="min-w-0 space-y-3.5">
      {/* =====================================
          PUBLISHED BULLETINS HEADER
      ===================================== */}

      <div className="space-y-3">
        <h2 className="font-display text-[19px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
          Published Bulletins
        </h2>

        {/* ===================================
            FEED FILTER TABS
        =================================== */}

        <div className="flex min-w-0 items-center gap-4 overflow-x-auto border-b border-[var(--office-border-strong)]">
          {FEED_TABS.map((tab) => {
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap border-b-[3px] bg-transparent px-1.5 pt-1 pb-2.5 transition-colors ${
                  isActive
                    ? `${tab.activeClass} font-bold`
                    : "border-transparent font-medium text-[color:var(--office-text-secondary)] hover:text-[color:var(--office-text)]"
                }`}
                style={{
                  fontSize: "12px",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ===================================
            BULLETIN SEARCH
        =================================== */}

        <div className="relative w-full">
          <Search
            size={15}
            strokeWidth={1.8}
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[color:var(--office-text-secondary)]"
          />

          <input
            type="text"
            aria-label="Search published bulletins"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference code, barangay, crop..."
            className="w-full min-w-0 rounded-md border border-[var(--office-border-strong)] bg-[var(--office-surface)] py-2 pr-3 pl-9 text-[color:var(--office-text)] placeholder:text-[color:var(--office-text-secondary)] transition-colors focus:border-[var(--office-primary)] focus:outline-none"
            style={{
              fontSize: "12px",
            }}
          />
        </div>
      </div>

      {/* =====================================
          LOADING STATE
      ===================================== */}

      {loading ? (
        <div className="flex min-h-[180px] flex-col items-center justify-center gap-2.5 rounded-[10px] border border-[var(--office-border)] bg-[var(--office-surface)] p-8 text-center">
          <Loader2
            size={22}
            strokeWidth={1.8}
            className="animate-spin text-[color:var(--office-primary)]"
          />

          <p className="text-xs font-medium text-[color:var(--office-text-secondary)]">
            Loading OCVAS advisories and articles...
          </p>
        </div>
      ) : filtered.length === 0 ? (
        /* ===================================
           EMPTY STATE
        =================================== */

        <div className="flex min-h-[200px] flex-col items-center justify-center rounded-[10px] border border-dashed border-[var(--office-border-strong)] bg-[var(--office-surface)] p-8 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--office-surface-subtle)]">
            <FileText
              size={21}
              strokeWidth={1.6}
              className="text-[color:var(--office-text-secondary)]"
            />
          </div>

          <p className="text-sm font-bold text-[color:var(--office-text)]">
            No bulletins match this filter
          </p>

          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[color:var(--office-text-secondary)]">
            Publish an Early Warning from an active outbreak zone or draft a
            proactive Reference Article on the left.
          </p>
        </div>
      ) : (
        /* ===================================
           PUBLISHED BULLETIN LIST
        =================================== */

        <div className="overflow-hidden rounded-[10px] border border-[var(--office-border-strong)] bg-[var(--office-surface)] divide-y divide-[var(--office-border)]">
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
