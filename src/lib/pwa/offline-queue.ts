import { putStoreItem, getAllStoreItems, clearAllStoreItems, STORES } from "@/lib/storage/idb";

export interface PendingMutation {
  id?: number;
  url: string;
  method: "POST" | "PUT" | "DELETE" | "PATCH";
  body?: unknown;
  timestamp: number;
}

export async function queueOfflineMutation(url: string, method: "POST" | "PUT" | "DELETE" | "PATCH", body?: unknown): Promise<void> {
  const mutation: PendingMutation = {
    url,
    method,
    body,
    timestamp: Date.now(),
  };
  await putStoreItem(STORES.PENDING_MUTATIONS, mutation);
  console.log("[Offline Queue] Request queued for auto-replay:", mutation);
}

export async function replayPendingMutations(): Promise<void> {
  if (typeof window === "undefined" || !navigator.onLine) return;

  try {
    const pending = await getAllStoreItems<PendingMutation>(STORES.PENDING_MUTATIONS);
    if (!pending || pending.length === 0) return;

    console.log(`[Offline Queue] Replaying ${pending.length} pending mutations...`);

    for (const item of pending) {
      try {
        await fetch(item.url, {
          method: item.method,
          headers: { "Content-Type": "application/json" },
          body: item.body ? JSON.stringify(item.body) : undefined,
        });
      } catch (err) {
        console.warn(`[Offline Queue] Failed to replay mutation ${item.url}:`, err);
      }
    }

    await clearAllStoreItems(STORES.PENDING_MUTATIONS);
    console.log("[Offline Queue] All pending mutations replayed successfully.");
  } catch (err) {
    console.warn("[Offline Queue] Error during replay process:", err);
  }
}

// Auto-register listener when reconnected
if (typeof window !== "undefined") {
  window.addEventListener("online", () => {
    replayPendingMutations();
  });
}
