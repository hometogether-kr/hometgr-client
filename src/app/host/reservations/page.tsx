import { redirect } from "next/navigation";
import { z } from "zod";

import {
  normalizeReservationPage,
  normalizeReservationTab,
  ReservationsPage,
} from "@/pages-layer/reservations";
import { ROUTES } from "@/shared/config";

export const metadata = { title: "집주인 예약 관리" };

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function Page({ searchParams }: PageProps) {
  const { id, status, tab, page } = await searchParams;
  if (typeof id === "string" && z.uuid().safeParse(id).success) {
    redirect(ROUTES.hostReservationDetail(id));
  }
  return (
    <ReservationsPage
      viewer="host"
      activeTab={normalizeReservationTab(status ?? tab)}
      requestedPage={normalizeReservationPage(page)}
    />
  );
}
