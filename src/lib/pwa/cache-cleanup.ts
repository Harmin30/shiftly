import { clearEntireDatabase } from "@/lib/storage/idb";

export async function clearOfflineDataOnLogout(): Promise<void> {
  if (typeof window === "undefined") return;

  try {
    // 1. Purge all IndexedDB tables (shifts, profile, leave, activity, pending_mutations)
    await clearEntireDatabase();

    // 2. Clear localStorage keys
    localStorage.removeItem("shiftly_pwa_dismissed");
    localStorage.removeItem("shiftly_visit_count");

    // 3. Post CLEAR_CACHE message to Service Worker
    if ("serviceWorker" in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({ type: "CLEAR_CACHE" });
    }

    console.log("[Shiftly PWA] Offline user cache purged successfully on logout.");
  } catch (err) {
    console.warn("[Shiftly PWA] Error purging offline cache on logout:", err);
  }
}
