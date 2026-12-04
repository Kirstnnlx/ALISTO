export type ReportDraftForm = {
  category: "pest" | "weather" | "water" | "other" | "";
  assistance: "help" | "inspection" | "information" | "unsure" | "";
  description: string;
  selectedCrops: string[];
};

export type ReportDraft = {
  step: number;
  form: ReportDraftForm;
  photos: File[];
  updatedAt: number;
};

const DB_NAME = "alisto-farmer-drafts";
const STORE_NAME = "report_drafts";
const DB_VERSION = 1;

function openDraftDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported in this browser."));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to open draft database."));
  });
}

export async function getReportDraft(
  userId: string,
): Promise<ReportDraft | null> {
  const db = await openDraftDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const request = store.get(userId);

    request.onsuccess = () => {
      resolve((request.result as ReportDraft | undefined) ?? null);
    };
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to read report draft."));
    tx.oncomplete = () => db.close();
  });
}

export async function saveReportDraft(
  userId: string,
  draft: ReportDraft,
): Promise<void> {
  const db = await openDraftDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.put(draft, userId);

    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to save report draft."));
    tx.oncomplete = () => db.close();
  });
}

export async function clearReportDraft(userId: string): Promise<void> {
  const db = await openDraftDb();

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.delete(userId);

    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(request.error ?? new Error("Failed to clear report draft."));
    tx.oncomplete = () => db.close();
  });
}