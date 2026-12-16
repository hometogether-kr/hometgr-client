"use client";
import { useSyncExternalStore } from "react";

const breakpoint = "(min-width: 801px)";
function subscribe(callback: () => void) {
  const media = window.matchMedia(breakpoint);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
export function useGuestDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(breakpoint).matches,
    () => true,
  );
}
