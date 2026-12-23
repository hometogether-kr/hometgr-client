import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useEffectEvent } from "react";

export function untilMidnight(now: number) {
  const day = 86400000;
  return day - ((now + 9 * 3600000) % day);
}

export function useMapRefresh(reload: () => void) {
  const client = useQueryClient();
  const refresh = useEffectEvent(reload);
  useEffect(() => {
    let pending = 0,
      midnight = 0;
    function schedule() {
      window.clearTimeout(pending);
      if (document.visibilityState === "visible") pending = window.setTimeout(() => refresh(), 80);
    }
    function arm() {
      midnight = window.setTimeout(() => {
        schedule();
        arm();
      }, untilMidnight(Date.now()));
    }
    function pageshow(event: PageTransitionEvent) {
      if (event.persisted) schedule();
    }
    const unsubscribe = client.getQueryCache().subscribe((event) => {
      if (
        event.type === "updated" &&
        event.action.type === "invalidate" &&
        (event.query.queryKey as readonly unknown[])[0] === "contracts"
      )
        schedule();
    });
    arm();
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("pageshow", pageshow);
    return () => {
      unsubscribe();
      window.clearTimeout(pending);
      window.clearTimeout(midnight);
      window.removeEventListener("pageshow", pageshow);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [client]);
}
