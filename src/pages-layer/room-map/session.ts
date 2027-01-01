import { z } from "zod";

import { getSelectedRegion } from "@/domains/region";
import { GENDER_PREFERENCES, ROOM_TYPES, type RoomMapFilters } from "@/domains/room";
import { parseRoomFilter } from "@/features/filter-rooms";
import { readMapTarget } from "@/features/search-place";
import { ROUTES } from "@/shared/config";
import type { Selection } from "@/widgets/room-map-canvas";

const snapshot = z.object({
  savedAt: z.number(),
  center: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  level: z.number().int().min(1).max(14),
  keyword: z.string().max(300),
  place: z.string().max(300),
  filters: z.object({
    immediateOnly: z.boolean().optional(),
    preferredGender: z.enum(GENDER_PREFERENCES).optional(),
    buildingTypes: z.array(z.enum(ROOM_TYPES)).optional(),
    availableFrom: z.iso.date().optional(),
  }),
  selection: z
    .object({
      pinKey: z.string(),
      roomIds: z.array(z.string()).max(200),
      focusedRoomId: z.string().nullable(),
    })
    .nullable(),
  scroll: z.number().nonnegative(),
  expanded: z.boolean(),
  scrollRequest: z.number().int().nonnegative(),
});
type Saved = z.infer<typeof snapshot>;
type State = Omit<Saved, "selection" | "filters" | "savedAt"> & {
  selection: Selection;
  filters: RoomMapFilters;
};
const prefix = "ht.map.v1.";
const lifetime = 30 * 60 * 1000;
const memory = new Map<string, State & { savedAt: number }>();
export function saveMap(id: string, state: State) {
  const entry = { ...state, savedAt: Date.now() };
  memory.set(id, entry);
  if (memory.size > 10) memory.delete(memory.keys().next().value ?? "");
  try {
    const index = z
      .array(z.string())
      .catch([])
      .parse(JSON.parse(sessionStorage.getItem(prefix + "index") ?? "[]"))
      .filter((key) => key !== id);
    while (index.length >= 10) sessionStorage.removeItem(prefix + index.shift());
    sessionStorage.setItem(prefix + "index", JSON.stringify([...index, id]));
    sessionStorage.setItem(prefix + id, JSON.stringify(entry));
  } catch {
    /* 브라우저 저장소 차단 시 현재 탭의 메모리 사용 */
  }
}
export function openMap() {
  const url = new URL(location.href);
  const params = url.searchParams;
  const token = z.uuid().safeParse(params.get("view"));
  const id = token.success ? token.data : crypto.randomUUID();
  const filter = parseRoomFilter(Object.fromEntries(params));
  const initialFilters: RoomMapFilters = {
    ...(filter.moveInDate && { availableFrom: filter.moveInDate }),
    ...(filter.gender && { preferredGender: filter.gender }),
    ...(filter.roomTypes.length && { buildingTypes: filter.roomTypes }),
  };
  const home = getSelectedRegion(filter.sido, filter.sigungu);
  params.set("view", id);
  if (!token.success) history.replaceState(null, "", url);
  const href = ROUTES.roomMap + "?view=" + id;
  let raw: unknown = memory.get(id);
  try {
    raw ??= JSON.parse(sessionStorage.getItem(prefix + id) ?? "null");
  } catch {
    /* 손상된 항목 무시 */
  }
  const data = snapshot.safeParse(raw);
  const saved = data.success && Date.now() - data.data.savedAt < lifetime ? data.data : null;
  const target = saved ? null : readMapTarget(params);
  const region =
    target?.type === "region"
      ? target
      : !saved && !target && home
        ? { type: "region" as const, fullName: home.label }
        : null;
  const landmark = target?.type === "landmark" ? target : null;
  const area = target?.type === "area" ? target : null;
  return { id, href, saved, region, landmark, area, initialFilters };
}
