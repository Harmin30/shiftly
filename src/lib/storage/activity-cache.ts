import { putStoreItem, getAllStoreItems, STORES } from "./idb";

export interface CachedActivity {
  id: string;
  type?: string;
  description?: string;
  timestamp?: string;
  updatedAt?: number;
  [key: string]: unknown;
}

export async function saveActivityToCache(activities: CachedActivity[]): Promise<void> {
  if (!Array.isArray(activities) || activities.length === 0) return;
  for (const act of activities) {
    if (act && act.id) {
      await putStoreItem(STORES.ACTIVITY, { ...act, updatedAt: Date.now() });
    }
  }
}

export async function getCachedActivity(): Promise<CachedActivity[]> {
  return getAllStoreItems<CachedActivity>(STORES.ACTIVITY);
}
