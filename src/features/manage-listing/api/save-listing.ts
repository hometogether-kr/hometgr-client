import { z } from "zod";

import { fetchManagedRoom, type ManagedRoom, managedRoomSchema } from "@/domains/listing-draft";
import { ApiError, apiRequest } from "@/shared/api";

import type { ListingEditSnapshot } from "../model/listing-management";

const staged = z.object({
  items: z
    .array(
      z.object({
        id: z.uuid(),
        status: z.literal("staged"),
        expiresAt: z.iso.datetime({ offset: true }),
      }),
    )
    .length(1),
});
const conflict = "다른 곳에서 수정된 매물입니다. 입력한 내용을 확인하고 새로고침해주세요.";

// 동일 편집 세션의 재시도는 사진과 최종 저장 요청 키를 재사용합니다.
export function createListingSaver() {
  const uploads = new WeakMap<
    File,
    { key: string; item?: z.infer<typeof staged>["items"][number] }
  >();
  let previous: { json: string; key: string } | undefined;
  return async (room: ManagedRoom, snapshot: ListingEditSnapshot) => {
    const path = `/host/rooms/${room.roomId}`;
    const ids = new Map<string, string>();
    for (const { file, id } of snapshot.newPhotos ?? []) {
      let upload = uploads.get(file);
      if (!upload || (upload.item && Date.parse(upload.item.expiresAt) <= Date.now())) {
        upload = { key: crypto.randomUUID() };
        uploads.set(file, upload);
      }
      if (!upload.item) {
        const formData = new FormData();
        formData.append("files", file);
        const result = await apiRequest({
          path: path + "/media-staging",
          method: "POST",
          headers: { "Idempotency-Key": upload.key },
          formData,
          schema: staged,
        });
        upload.item = result.items[0];
      }
      ids.set(id, upload.item.id);
    }
    const mediaIds = snapshot.media.map((p) => ids.get(p.id) ?? p.id);
    const {
      registrant,
      location,
      household,
      privateSpace,
      commonFacilities,
      preferences,
      pricing,
      descriptions,
    } = snapshot.data;
    // 생략한 주소 필드는 서버가 기존 값으로 채우므로 사용자가 지운 값만 null로 전송합니다.
    const clearedAddress = Object.fromEntries(
      Object.entries(room.data.location ?? {})
        .filter(
          ([key, value]) =>
            key !== "buildingTypeOther" && value && !Object.hasOwn(location ?? {}, key),
        )
        .map(([key]) => [key, null]),
    );
    const original = [...room.media].sort((a, b) => a.displayOrder - b.displayOrder);
    const unchanged =
      original.length === mediaIds.length && original.every((p, i) => p.id === mediaIds[i]);
    const representativeMediaId = unchanged
      ? (original.find((p) => p.isRepresentative)?.id ?? mediaIds[0])
      : mediaIds[0];
    const content = {
      title: snapshot.title,
      registrant,
      location: { ...location, ...clearedAddress },
      household,
      privateSpace,
      commonFacilities,
      preferences,
      pricing,
      descriptions,
      photos: { mediaIds, representativeMediaId },
    };
    const body = {
      expectedVersion: room.version,
      content,
    };
    const json = JSON.stringify(body);
    if (previous?.json !== json) previous = { json, key: crypto.randomUUID() };
    const key = previous.key;
    return patchListing(path, body, key);
  };
}

async function patchListing(
  path: string,
  body: { expectedVersion: number; content: object; isPublic?: boolean },
  key: string,
) {
  const send = () =>
    apiRequest({
      path,
      method: "PATCH",
      body,
      headers: { "Idempotency-Key": key },
      schema: managedRoomSchema,
    });
  try {
    return await send();
  } catch (error) {
    if (error instanceof ApiError && error.kind === "network") return send();
    if (error instanceof ApiError && error.code === "VERSION_CONFLICT") throw new Error(conflict);
    throw error;
  }
}

// 공개 설정 전용 PATCH가 없어 최신 원본을 그대로 보내고 버전 충돌 시 저장을 중단합니다.
export async function setListingVisibility(roomId: string, isPublic: boolean) {
  const room = await fetchManagedRoom(roomId);
  if (!room.actions.changeVisibility.allowed) throw new Error("현재 공개 설정을 변경할 수 없어요.");
  if (room.isPublic === isPublic) return;
  const photos = {
    mediaIds: room.photos.map((photo) => photo.id),
    representativeMediaId: room.photos.find((photo) => photo.isRepresentative)?.id,
  };
  if (!photos.representativeMediaId) throw new Error("대표 사진을 먼저 확인해주세요.");
  const updated = await patchListing(
    `/host/rooms/${room.roomId}`,
    {
      expectedVersion: room.version,
      isPublic,
      content: { ...room.content, photos },
    },
    crypto.randomUUID(),
  );
  if (updated.isPublic !== isPublic)
    throw new Error("공개 상태가 변경됐어요. 목록을 다시 확인해주세요.");
}
