// Shiftly Production IndexedDB Storage Helper

const DB_NAME = "ShiftlyOfflineDB";
const DB_VERSION = 1;

export const STORES = {
  SHIFTS: "shifts",
  PROFILE: "profile",
  LEAVE: "leave",
  ACTIVITY: "activity",
  HOSPITALS: "hospitals",
  PENDING_MUTATIONS: "pending_mutations",
} as const;

export function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !("indexedDB" in window)) {
      reject(new Error("IndexedDB not supported in this environment"));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      
      if (!db.objectStoreNames.contains(STORES.SHIFTS)) {
        db.createObjectStore(STORES.SHIFTS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.PROFILE)) {
        db.createObjectStore(STORES.PROFILE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.LEAVE)) {
        db.createObjectStore(STORES.LEAVE, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.ACTIVITY)) {
        db.createObjectStore(STORES.ACTIVITY, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.HOSPITALS)) {
        db.createObjectStore(STORES.HOSPITALS, { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains(STORES.PENDING_MUTATIONS)) {
        db.createObjectStore(STORES.PENDING_MUTATIONS, { keyPath: "id", autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function putStoreItem<T>(storeName: string, item: T): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`[IDB] Error putting item to ${storeName}:`, err);
  }
}

export async function getAllStoreItems<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readonly");
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`[IDB] Error reading ${storeName}:`, err);
    return [];
  }
}

export async function clearAllStoreItems(storeName: string): Promise<void> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, "readwrite");
      const store = tx.objectStore(storeName);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn(`[IDB] Error clearing store ${storeName}:`, err);
  }
}

export async function clearEntireDatabase(): Promise<void> {
  try {
    const db = await openDB();
    const storeNames = Array.from(db.objectStoreNames);
    const tx = db.transaction(storeNames, "readwrite");
    storeNames.forEach((name) => tx.objectStore(name).clear());
  } catch (err) {
    console.warn("[IDB] Error purging database:", err);
  }
}
