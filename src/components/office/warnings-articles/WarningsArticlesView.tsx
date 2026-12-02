import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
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
    null
  );
  const [bannerError, setBannerError] = useState<string | null>(null);

  const availableBarangays = useMemo(
    () => BARANGAYS.map((b) => b.value),
    []
  );

  const refreshBulletins = useCallback(async () => {
    setLoading(true);
    setBannerError(null);
    try {
      const items = await fetchOcvasBulletins();
      setBulletins(items);
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : "Failed to load OCVAS bulletins."
      );
    } finally {
      setLoading(false);
    }
  }, []);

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
              : "Failed to load OCVAS bulletins."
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
        err instanceof Error ? err.message : "Failed to archive bulletin."
      );
    } finally {
      setBusyBulletinId(null);
    }
  };

  const formKey = editingBulletin
    ? `edit-${editingBulletin.id}-${editingBulletin.updated_at}`
    : initialDraft
      ? `draft-${initialDraft.clusterKey ?? initialDraft.title}`
      : "compose-default";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-alisto-primary">
            Warnings & Extension Articles
          </h1>
          <p className="text-xs text-alisto-muted">
            Issue geo-targeted Early Warnings from outbreak clusters or publish
            proactive DA-aligned farming guides.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshBulletins()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-alisto-surface-border bg-white px-3 py-2 text-xs font-semibold text-alisto-primary shadow-2xs transition hover:border-alisto-primary disabled:opacity-50"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
          <span>Refresh Feed</span>
        </button>
      </div>

      {bannerError && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800">
          {bannerError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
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

        <div className="lg:col-span-7">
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