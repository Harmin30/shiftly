import { putStoreItem, getAllStoreItems, STORES } from "./idb";

export interface CachedShift {
  id: string;
  title?: string;
  date?: string;
  startTime?: string;
  endTime?: string;
  department?: string;
  hospital?: string;
  status?: string;
  updatedAt?: number;
  [key: string]: unknown;
}

export async function saveShiftsToCache(shifts: CachedShift[]): Promise<void> {
  if (!Array.isArray(shifts) || shifts.length === 0) return;
  for (const shift of shifts) {
    if (shift && shift.id) {
      await putStoreItem(STORES.SHIFTS, { ...shift, updatedAt: Date.now() });
    }
  }
}

export async function getCachedShifts(): Promise<CachedShift[]> {
  return getAllStoreItems<CachedShift>(STORES.SHIFTS);
}
