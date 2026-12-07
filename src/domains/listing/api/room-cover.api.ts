import { apiRequest } from "@/shared/api";

import { publicRoomDetailSchema } from "./room.dto";
import { toRoomDetail } from "./room.mapper";

export async function fetchRoomCover(roomId: string, signal: AbortSignal) {
  const room = await apiRequest({
    path: `/rooms/${encodeURIComponent(roomId)}`,
    schema: publicRoomDetailSchema,
    signal,
  });
  const { addressRegion, photos, host } = toRoomDetail(room);
  const representative =
    room.viewerAccess === "full"
      ? room.media.find((photo) => photo.isRepresentative)?.readUrl
      : undefined;
  return { imageUrl: representative ?? photos[0]?.url ?? null, addressRegion, hostName: host.name };
}
