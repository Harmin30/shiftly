import { putStoreItem, getAllStoreItems, STORES } from "./idb";

export interface CachedProfile {
  id: string;
  name?: string;
  email?: string;
  role?: string;
  department?: string;
  hospitals?: string[];
  avatarUrl?: string;
  updatedAt?: number;
  [key: string]: unknown;
}

export async function saveProfileToCache(profile: CachedProfile): Promise<void> {
  if (profile && (profile.id || profile.email)) {
    const key = profile.id || "current_user";
    await putStoreItem(STORES.PROFILE, { ...profile, id: key, updatedAt: Date.now() });
  }
}

export async function getCachedProfile(): Promise<CachedProfile | null> {
  const items = await getAllStoreItems<CachedProfile>(STORES.PROFILE);
  return items.length > 0 ? items[0] : null;
}
