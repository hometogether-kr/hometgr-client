"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

interface PageHistory {
  currentEntry: { index: number } | null;
  entries(): { url: string | null }[];
}

export function ProfileBackLink({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      replace
      onNavigate={(event) => {
        // 직접 진입하거나 이전 페이지를 알 수 없으면 명시한 경로로 이동한다.
        const navigation = (window as Window & { navigation?: PageHistory }).navigation;
        if (!navigation?.currentEntry) return;
        const previous = navigation.entries()[navigation.currentEntry.index - 1]?.url;
        if (!previous) return;
        const from = new URL(previous);
        const target = new URL(href, window.location.origin);
        if (from.origin === target.origin && from.pathname === target.pathname) {
          event.preventDefault();
          router.back();
        }
      }}
    >
      {children}
    </Link>
  );
}
