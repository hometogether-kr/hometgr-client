import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { ReservationDetailPage } from "@/pages-layer/reservation-detail";

export const metadata: Metadata = {
  title: "예약 상세",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <ReservationDetailPage reservationId={id} />;
}
