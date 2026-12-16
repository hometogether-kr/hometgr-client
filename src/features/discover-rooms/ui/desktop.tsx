"use client";
import type { ReactNode } from "react";

import { ReservationThumbnail, type VisitRoom } from "@/domains/reservation";
import { LivingCover } from "@/domains/room";
import { useGuestDesktop } from "@/shared/lib/use-guest-desktop";

import { useRooms } from "../model/use-rooms";

export function GuestViewport({ children, mobile }: { children: ReactNode; mobile: ReactNode }) {
  return useGuestDesktop() ? children : mobile;
}
export function SummaryCover({ id, mobile }: { id: string; mobile: ReactNode }) {
  const desktop = useGuestDesktop();
  const { data } = useRooms({}, desktop);
  return desktop ? <LivingCover room={data?.find((room) => room.id === id)} /> : mobile;
}

export function GuestVisitCover({ room, eager = false }: { room: VisitRoom; eager?: boolean }) {
  return (
    <SummaryCover
      id={room.id}
      mobile={
        <ReservationThumbnail
          key={room.thumbnailUrl}
          src={room.thumbnailUrl}
          alt={room.title}
          eager={eager}
        />
      }
    />
  );
}
