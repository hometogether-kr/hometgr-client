"use client";

import { useRef, useState } from "react";

import { LeaseError, messageFor } from "../api/browser";

export function useLeaseTask() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function run(task: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (cause) {
      if (cause instanceof LeaseError && cause.code === "ACCESS_EXPIRED") {
        window.location.reload();
        return;
      }
      setError(messageFor(cause));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}
