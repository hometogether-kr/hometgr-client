import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ReservationDetailPage } from "@/pages-layer/reservation-detail";

export const metadata: Metadata = {
  title: "예약 상세",
};

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string | string[]; action?: string | string[] }>;
}

export default async function Page({ params, searchParams }: PageProps) {
  const [{ id }, { view, action }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  return (
    <ReservationDetailPage
      reservationId={id}
      showSubmission={view === "submitted"}
      openScheduleChange={action === "change"}
    />
  );
}
