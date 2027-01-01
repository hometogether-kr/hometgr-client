import { z } from "zod";

import { apiRequest } from "@/shared/api";

import { draftDataSchema, draftDescriptionsDataSchema, draftMediaSchema } from "./draft.dto";
import { hostRoomLocationSchema } from "./host-room.api";

const action = z.object({ allowed: z.boolean(), reasonCode: z.string().nullable() });
const photo = draftMediaSchema
  .pick({ id: true, displayOrder: true, isRepresentative: true })
  .extend({
    readUrl: z.string().nullable(),
    state: z.enum(["available", "failed", "unavailable"]),
  });
const card = z.object({
  id: z.uuid(),
  version: z.number().int().positive(),
  roomStatus: z.string(),
  registrationContractVersion: z.number().nullable(),
  visibility: z.object({ isPublic: z.boolean() }),
  actions: z.object({ edit: action, changeVisibility: action }),
  protection: z.object({ lockedFieldPaths: z.array(z.string()), warnings: z.array(z.string()) }),
});
export const managedRoomSchema = z
  .object({
    room: card.extend({
      content: draftDataSchema
        .omit({ media: true, contact: true })
        .extend({ title: z.string().nullable() }),
      photos: z.array(photo),
    }),
  })
  .transform(({ room }) => {
    const { title, ...data } = room.content;
    return {
      ...room,
      roomId: room.id,
      title,
      isPublic: room.visibility.isPublic,
      data: { ...data, contact: null, media: null },
      media: room.photos.map((p) => ({
        ...p,
        readUrl: p.readUrl || "/images/listing-management/info.svg",
      })),
    };
  });
export type ManagedRoom = z.output<typeof managedRoomSchema>;

// 등록 방식이나 편집 가능 여부와 관계없이 본인 매물을 확인하는 데 필요한 값만 읽습니다.
const previewSchema = z.object({
  room: z.object({
    id: z.uuid(),
    content: z.object({
      location: hostRoomLocationSchema,
      descriptions: draftDescriptionsDataSchema.pick({ roomDescription: true }),
      privateSpace: z.object({
        rentalSpaceType: z.string().nullable(),
        rentalSpaceTypeOther: z.string().nullish(),
      }),
      pricing: z.object({
        depositKrw: z.int().nullable(),
        monthlyRentKrw: z.int().nullable(),
        maintenanceFeeKrw: z.int().nullable(),
      }),
    }),
    photos: z.array(photo.pick({ isRepresentative: true, readUrl: true, state: true })),
  }),
});

export async function fetchHostRoomPreview(id: string, signal?: AbortSignal) {
  const { room } = await apiRequest({
    path: `/host/rooms/${encodeURIComponent(id)}`,
    headers: { "X-Host-Room-View": "management" },
    signal,
    schema: previewSchema,
  });
  if (room.id !== id) throw new Error("매물 정보를 다시 확인해주세요.");
  const { location, descriptions, privateSpace, pricing } = room.content;
  const photos = room.photos.filter((item) => item.state === "available" && item.readUrl);
  const cover = photos.find((item) => item.isRepresentative) ?? photos[0];
  return {
    location,
    imageUrl: cover?.readUrl,
    description: descriptions.roomDescription?.trim(),
    space:
      privateSpace.rentalSpaceType === "onePrivateRoom"
        ? "개인실"
        : privateSpace.rentalSpaceTypeOther?.trim(),
    pricing,
  };
}

export async function fetchManagedRoom(id: string, signal?: AbortSignal) {
  const response = await apiRequest({
    path: `/host/rooms/${encodeURIComponent(id)}`,
    headers: { "X-Host-Room-View": "management" },
    signal,
    schema: z.object({ room: card.passthrough() }),
  });
  if (response.room.id !== id) throw new Error("매물 정보를 다시 확인해주세요.");
  if (!response.room.actions.edit.allowed)
    throw new Error(
      response.room.actions.edit.reasonCode === "LEGACY_MAPPING_REQUIRED"
        ? "이전 등록 정보의 확인이 필요해요. 관리자에게 문의해주세요."
        : "심사 중이거나 승인되지 않은 매물은 수정할 수 없어요.",
    );
  const parsed = managedRoomSchema.safeParse(response);
  if (!parsed.success) throw new Error("매물 정보를 불러올 수 없어요. 등록 정보를 확인해주세요.");
  return parsed.data;
}
