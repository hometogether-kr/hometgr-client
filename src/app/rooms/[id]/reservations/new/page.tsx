import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { VisitRequestPage } from "@/pages-layer/visit-request";

export const metadata: Metadata = { title: "방문 예약 신청" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  return <VisitRequestPage roomId={id} />;
}
