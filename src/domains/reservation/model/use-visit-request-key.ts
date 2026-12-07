"use client";

import { useRef } from "react";

export function useVisitRequestKey() {
  const request = useRef<{ payload: string; key: string } | null>(null);

  // When the response is lost, the same intent must replay the original write.
  return (payload: object) => {
    const signature = JSON.stringify(payload);
    if (request.current?.payload !== signature) {
      request.current = { payload: signature, key: crypto.randomUUID() };
    }
    return request.current.key;
  };
}
