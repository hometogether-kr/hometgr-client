import { z } from "zod";

import { apiRequest } from "@/shared/api";

import { draftDataSchema, draftMediaSchema } from "./draft.dto";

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
