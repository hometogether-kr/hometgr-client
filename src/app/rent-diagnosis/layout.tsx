import type { Metadata } from "next";
import type { ReactNode } from "react";

import { ConsultationProvider } from "@/features/request-host-consultation";
import { SiteLayout } from "@/widgets/site-layout";

export const metadata: Metadata = { title: "빈방 월세 진단" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <SiteLayout contentClassName="[&:is(main)]:min-h-[calc(100dvh-252px)]">
      <ConsultationProvider>{children}</ConsultationProvider>
    </SiteLayout>
  );
}
