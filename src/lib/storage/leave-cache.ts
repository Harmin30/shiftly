import { putStoreItem, getAllStoreItems, STORES } from "./idb";

export interface CachedLeaveRequest {
  id: string;
  startDate?: string;
  endDate?: string;
  reason?: string;
  status?: string;
  updatedAt?: number;
  [key: string]: unknown;
}

export async function saveLeaveRequestsToCache(leaveRequests: CachedLeaveRequest[]): Promise<void> {
  if (!Array.isArray(leaveRequests) || leaveRequests.length === 0) return;
  for (const leave of leaveRequests) {
    if (leave && leave.id) {
      await putStoreItem(STORES.LEAVE, { ...leave, updatedAt: Date.now() });
    }
  }
}

export async function getCachedLeaveRequests(): Promise<CachedLeaveRequest[]> {
  return getAllStoreItems<CachedLeaveRequest>(STORES.LEAVE);
}
