"use client";

import { useState } from "react";

export function DraftFormNotice({ warnings }: { warnings: readonly string[] }) {
  const [recoveryWarnings] = useState(warnings);
  if (!recoveryWarnings.length) return null;
  return (
    <div className="space-y-2 text-sm">
      {recoveryWarnings.map((warning) => (
        <p key={warning} role="alert" className="text-system-error">
          {warning}
        </p>
      ))}
    </div>
  );
}
