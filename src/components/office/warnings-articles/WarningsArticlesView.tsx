import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ChevronRight, AlertTriangle } from "lucide-react";

import { BARANGAYS } from "../../../data/barangays";

import {
  archiveOcvasBulletin,
  fetchOcvasBulletins,
  publishOcvasBulletin,
  updateOcvasBulletinWithLock,
  type BulletinDraftPayload,
  type BulletinType,
  type OcvasBulletin,
} from "../../../lib/services/office/bulletins";

import WarningComposeForm from "./WarningComposeForm";
import WarningFeedList from "./WarningFeedList";

interface WarningsArticlesViewProps {
  currentUserId: string;
  currentUserName: string;
  initialDraft?: BulletinDraftPayload | null;
  onConsumeInitialDraft?: () => void;
}

export default function WarningsArticlesView({
  currentUserId,
  currentUserName,
  initialDraft = null,
  onConsumeInitialDraft,
}: WarningsArticlesViewProps) {
  const [bulletins, setBulletins] = useState<OcvasBulletin[]>([]);

  const [loading, setLoading] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [busyBulletinId, setBusyBulletinId] = useState<string | null>(null);

  const [editingBulletin, setEditingBulletin] = useState<OcvasBulletin | null>(
    null,
  );

  const [bannerError, setBannerError] = useState<string | null>(null);

  const availableBarangays = useMemo(() => BARANGAYS.map((b) => b.value), []);

  /* =========================================
     REFRESH BULLETINS
  ========================================= */

  const refreshBulletins = useCallback(async () => {
    setLoading(true);
    setBannerError(null);

    try {
      const items = await fetchOcvasBulletins();

      setBulletins(items);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Failed to load OCVAS bulletins.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  /* =========================================
     INITIAL BULLETIN FETCH
  ========================================= */

  useEffect(() => {
    let isMounted = true;

    (async () => {
      try {
        const items = await fetchOcvasBulletins();

        if (isMounted) {
          setBulletins(items);
          setBannerError(null);
        }
      } catch (err) {
        if (isMounted) {
          setBannerError(
            err instanceof Error
              ? err.message
              : "Failed to load OCVAS bulletins.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, []);

  /* =========================================
     PUBLISH BULLETIN
  ========================================= */

  const handlePublish = async (payload: {
    bulletinType: BulletinType;
    title: string;
    targetBarangays: string[];
    content: string;
    clusterKey: string | null;
    expiresAt: string | null;
  }) => {
    setSubmitting(true);

    try {
      await publishOcvasBulletin({
        ...payload,
        issuedById: currentUserId,
        issuedByName: currentUserName,
      });

      onConsumeInitialDraft?.();

      await refreshBulletins();
    } finally {
      setSubmitting(false);
    }
  };

  /* =========================================
     UPDATE BULLETIN
  ========================================= */

  const handleUpdate = async (payload: {
    id: string;
    expectedUpdatedAt: string;
    bulletinType: BulletinType;
    title: string;
    targetBarangays: string[];
    content: string;
    expiresAt: string | null;
  }) => {
    setSubmitting(true);

    try {
      await updateOcvasBulletinWithLock(payload);

      setEditingBulletin(null);

      await refreshBulletins();
    } finally {
      setSubmitting(false);
    }
  };

  /* =========================================
     ARCHIVE BULLETIN
  ========================================= */

  const handleArchive = async (bulletin: OcvasBulletin) => {
    setBusyBulletinId(bulletin.id);
    setBannerError(null);

    try {
      await archiveOcvasBulletin(bulletin.id, bulletin.updated_at);

      if (editingBulletin?.id === bulletin.id) {
        setEditingBulletin(null);
      }

      await refreshBulletins();
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Failed to archive bulletin.",
      );
    } finally {
      setBusyBulletinId(null);
    }
  };

  /* =========================================
     COMPOSER FORM KEY
  ========================================= */

  const formKey = editingBulletin
    ? `edit-${editingBulletin.id}-${editingBulletin.updated_at}`
    : initialDraft
      ? `draft-${initialDraft.clusterKey ?? initialDraft.title}`
      : "compose-default";

  return (
    <div className="space-y-4">
      {/* =====================================
          PAGE HEADER
      ===================================== */}

      <div className="space-y-2 border-b border-[var(--office-border)] pb-3">
        {/* BREADCRUMB */}

        <div className="flex items-center gap-1.5 text-[11px] font-medium text-[color:var(--office-text-secondary)]">
          <span>Workspace</span>

          <ChevronRight size={12} strokeWidth={1.8} />

          <span className="font-semibold text-[color:var(--office-text)]">
            Warnings &amp; Articles
          </span>
        </div>

        {/* TITLE AND ACTIONS */}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[24px] font-extrabold leading-tight tracking-tight text-[color:var(--office-text)]">
              Warnings &amp; Extension Articles
            </h1>

            <p className="mt-0.5 text-[12px] leading-normal text-[color:var(--office-text-secondary)]">
              Issue geo-targeted Early Warnings from outbreak clusters or
              publish proactive DA-aligned farming guides.
            </p>
          </div>

          {/* REFRESH FEED BUTTON */}

          <button
            type="button"
            onClick={() => void refreshBulletins()}
            disabled={loading}
            className="group inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--office-border)] bg-[var(--office-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--office-text)] transition-colors hover:border-[var(--office-primary)] hover:bg-[var(--office-surface-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={14}
              strokeWidth={1.8}
              className={loading ? "animate-spin" : ""}
            />

            <span>Refresh Feed</span>
          </button>
        </div>
      </div>

      {/* =====================================
          ERROR MESSAGE
      ===================================== */}

      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-[var(--office-danger)] bg-[var(--office-danger-bg)] px-3.5 py-2.5 text-xs font-medium text-[color:var(--office-danger)]"
        >
          <AlertTriangle
            size={15}
            strokeWidth={1.8}
            className="mt-0.5 shrink-0"
          />

          <span className="leading-relaxed">{bannerError}</span>
        </div>
      )}

      {/* =====================================
          BULLETIN PUBLISHING WORKSPACE
      ===================================== */}

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
        {/* LEFT — BULLETIN COMPOSER */}

        <div className="min-w-0 lg:col-span-5 xl:col-span-4">
          <WarningComposeForm
            key={formKey}
            existingBulletins={bulletins}
            incomingDraft={initialDraft}
            editingBulletin={editingBulletin}
            availableBarangays={availableBarangays}
            submitting={submitting}
            onClearIncomingDraft={() => onConsumeInitialDraft?.()}
            onCancelEdit={() => setEditingBulletin(null)}
            onSubmitPublish={handlePublish}
            onSubmitUpdate={handleUpdate}
          />
        </div>

        {/* RIGHT — PUBLISHED BULLETIN FEED */}

        <div className="min-w-0 lg:col-span-7 xl:col-span-8">
          <WarningFeedList
            bulletins={bulletins}
            loading={loading}
            busyBulletinId={busyBulletinId}
            onEdit={(item) => {
              onConsumeInitialDraft?.();

              setEditingBulletin(item);
            }}
            onArchive={(item) => void handleArchive(item)}
          />
        </div>
      </div>
    </div>
  );
}
