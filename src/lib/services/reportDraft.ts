export type ReportDraft = {
  step: number;

  form: {
    category: "" | "pest" | "weather" | "water" | "other";

    assistance: "" | "help" | "inspection" | "information" | "unsure";

    description: string;
    selectedCrops: string[];
  };

  photos: File[];
  updatedAt: number;
};

const DB_NAME = "alisto-report-drafts";
const STORE_NAME = "drafts";
const DB_VERSION = 1;

let connection: Promise<IDBDatabase> | undefined;

// OPEN LOCAL DATABASE

function openDraftDatabase(): Promise<IDBDatabase> {
  if (!connection) {
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(STORE_NAME)) {
          database.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => {
        const database = request.result;

        database.onversionchange = () => {
          database.close();
          connection = undefined;
        };

        resolve(database);
      };

      request.onerror = () => {
        reject(request.error ?? new Error("Cannot open draft database."));
      };
    });

    void connection.catch(() => {
      connection = undefined;
    });
  }

  return connection;
}

// DATABASE TRANSACTION

async function runDraftTransaction<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDraftDatabase();

  return new Promise<T>((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, mode);

    const store = transaction.objectStore(STORE_NAME);

    const request = operation(store);

    transaction.oncomplete = () => {
      resolve(request.result);
    };

    transaction.onerror = () => {
      reject(transaction.error ?? new Error("Draft transaction failed."));
    };

    transaction.onabort = () => {
      reject(transaction.error ?? new Error("Draft transaction aborted."));
    };
  });
}

// SAVE FARMER DRAFT

export async function saveReportDraft(
  userId: string,
  draft: ReportDraft,
): Promise<void> {
  await runDraftTransaction("readwrite", (store) => store.put(draft, userId));
}

// RESTORE FARMER DRAFT

export async function getReportDraft(
  userId: string,
): Promise<ReportDraft | null> {
  const draft = await runDraftTransaction<ReportDraft | undefined>(
    "readonly",
    (store) => store.get(userId),
  );

  return draft ?? null;
}

// DELETE FARMER DRAFT

export async function clearReportDraft(userId: string): Promise<void> {
  await runDraftTransaction("readwrite", (store) => store.delete(userId));
}
