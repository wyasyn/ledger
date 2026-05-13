const IDB_NAME = "ledger-web-sqlite";
const IDB_VERSION = 1;
const STORE = "db";
const KEY = "snapshot";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onerror = () => reject(req.error ?? new Error("indexedDB open failed"));
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
}

export async function loadSqliteSnapshot(): Promise<Uint8Array | null> {
  const idb = await openDb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE, "readonly");
    const getReq = tx.objectStore(STORE).get(KEY);
    getReq.onerror = () => reject(getReq.error ?? new Error("idb get"));
    getReq.onsuccess = () => {
      const v = getReq.result as ArrayBuffer | Uint8Array | undefined;
      idb.close();
      if (!v) {
        resolve(null);
        return;
      }
      resolve(v instanceof Uint8Array ? v : new Uint8Array(v));
    };
  });
}

export async function saveSqliteSnapshot(data: Uint8Array): Promise<void> {
  const idb = await openDb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(STORE, "readwrite");
    tx.oncomplete = () => {
      idb.close();
      resolve();
    };
    tx.onerror = () => reject(tx.error ?? new Error("idb tx"));
    tx.objectStore(STORE).put(data, KEY);
  });
}
