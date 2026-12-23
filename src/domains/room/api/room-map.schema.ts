import { z } from "zod";

import { roomDtoSchema } from "./room.dto";

const MAX_CARDS = 200;
const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const pointSchema = z.object({ latitude, longitude });
export const mapCoordinatesSchema = z
  .object({
    bounds: z.object({ north: latitude, south: latitude, east: longitude, west: longitude }),
    center: pointSchema,
    origin: pointSchema.optional(),
  })
  .refine(
    ({ bounds: { north, south, east, west }, center }) =>
      north > south &&
      east > west &&
      center.latitude >= south &&
      center.latitude <= north &&
      center.longitude >= west &&
      center.longitude <= east,
  );

const count = z.number().int().nonnegative();
const locationSummarySchema = z.object({
  count: count.positive(),
  firstId: z.string().min(1),
  depositKrw: roomDtoSchema.shape.depositKrw,
  monthlyRentKrw: roomDtoSchema.shape.monthlyRentKrw,
  hasMatch: z.boolean(),
});

const roomMapItemSchema = roomDtoSchema.extend({
  id: z.string().min(1),
  media: roomDtoSchema.shape.media.max(1),
  latitude,
  longitude,
  distanceMeters: count,
  matchesFilter: z.boolean(),
  locationSummary: locationSummarySchema.optional(),
});

type MapItemDto = z.infer<typeof roomMapItemSchema>;

// 일치 매물은 전부 반환되므로 누락된 대표 카드가 있더라도 hasMatch는 검증할 수 있다.
function validLocationSummaries(items: MapItemDto[], areaTotal: number) {
  const groups = new Map<string, MapItemDto[]>();
  const visibleIds = new Set(items.map((item) => item.id));
  const firstIds = new Set<string>();
  for (const item of items) {
    const key = [item.latitude, item.longitude].join(",");
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }

  let accountedFor = 0;
  for (const group of groups.values()) {
    const first = group[0];
    const summary = first.locationSummary;
    if (!summary) {
      if (areaTotal > items.length || group.some((item) => item.locationSummary)) return false;
      accountedFor += group.length;
      continue;
    }
    const { count, firstId, depositKrw, monthlyRentKrw, hasMatch } = summary;
    if (
      firstIds.has(firstId) ||
      count < group.length ||
      hasMatch !== group.some((item) => item.matchesFilter)
    )
      return false;
    firstIds.add(firstId);
    accountedFor += count;
    if (visibleIds.has(firstId)) {
      if (
        first.id !== firstId ||
        first.depositKrw !== depositKrw ||
        first.monthlyRentKrw !== monthlyRentKrw
      )
        return false;
    } else if (count === group.length) return false;
    for (const { locationSummary: other } of group) {
      if (
        !other ||
        other.count !== count ||
        other.firstId !== firstId ||
        other.depositKrw !== depositKrw ||
        other.monthlyRentKrw !== monthlyRentKrw ||
        other.hasMatch !== hasMatch
      )
        return false;
    }
  }
  return accountedFor <= areaTotal;
}

// 확장 응답이 없는 구 서버에서 필터 밖 매물이 0건인 것처럼 보이지 않게 한다.
export const roomMapResponseSchema = z
  .object({
    status: z.enum(["OK", "ZOOM_REQUIRED"]),
    areaTotal: count,
    total: count,
    truncated: z.boolean(),
    items: z.array(roomMapItemSchema).max(MAX_CARDS),
  })
  .refine(
    ({ areaTotal, total, status, items, truncated }) => {
      if (total > areaTotal) return false;
      if (status === "ZOOM_REQUIRED") return total > MAX_CARDS && truncated && items.length === 0;
      const exceedsLimit = areaTotal > MAX_CARDS;
      if (truncated !== exceedsLimit) return false;
      if (items.length !== Math.min(areaTotal, MAX_CARDS)) return false;
      if (new Set(items.map((item) => item.id)).size !== items.length) return false;
      if (items.filter((item) => item.matchesFilter).length !== total) return false;
      return validLocationSummaries(items, areaTotal);
    },
    { message: "지도 매물 건수 또는 표시 제한 정보가 일치하지 않습니다." },
  );
