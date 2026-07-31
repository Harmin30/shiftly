"use client";

import { useState, useEffect } from "react";
import { getAllStoreItems, STORES } from "@/lib/storage/idb";

export function usePendingMutations() {
  const [pendingCount, setPendingCount] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;

    const refresh = async () => {
      try {
        const items = await getAllStoreItems(STORES.PENDING_MUTATIONS);
        if (isMounted) setPendingCount(items.length);
      } catch {
        if (isMounted) setPendingCount(0);
      }
    };

    const interval = setInterval(refresh, 5000);
    // Initial fetch scheduled asynchronously
    const timer = setTimeout(refresh, 0);

    return () => {
      isMounted = false;
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, []);

  return { pendingCount };
}
