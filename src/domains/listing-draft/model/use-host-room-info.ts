"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchHostRooms, hostRoomQueryKeys, type HostRoomSummary } from "../api/host-room.api";
import { fetchHostRoomPreview } from "../api/managed-room.api";

function indexRooms(rooms: HostRoomSummary[]) {
  return new Map(rooms.map((room) => [room.id, room]));
}

export function useHostRoomIndex(account: string | undefined) {
  const query = useQuery({
    queryKey: hostRoomQueryKeys.index(account ?? ""),
    queryFn: ({ signal }) => fetchHostRooms(signal),
    enabled: !!account,
    select: indexRooms,
    retry: false,
  });
  return account && !query.isError ? query.data : undefined;
}

export function useHostRoomPreview(account: string, roomId: string) {
  return useQuery({
    queryKey: hostRoomQueryKeys.preview(account, roomId),
    queryFn: ({ signal }) => fetchHostRoomPreview(roomId, signal),
    retry: false,
  });
}
