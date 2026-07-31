"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

export interface PortalProps {
  children: ReactNode;
}

const emptySubscribe = () => () => {};

export function Portal({ children }: PortalProps) {
  const isServer = useSyncExternalStore(
    emptySubscribe,
    () => false,
    () => true
  );

  if (isServer || typeof document === "undefined") {
    return null;
  }

  return createPortal(children, document.body);
}
