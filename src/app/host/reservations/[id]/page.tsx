import { notFound } from "next/navigation";
import { z } from "zod";

import { ReservationDetailPage } from "@/pages-layer/reservation-detail";

export const metadata = { title: "집주인 방문 예약 상세" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <ReservationDetailPage reservationId={id} viewer="host" />;
}
