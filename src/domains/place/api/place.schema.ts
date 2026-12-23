import { z } from "zod";

const latitude = z.number().min(-90).max(90);
const longitude = z.number().min(-180).max(180);
const pointSchema = z.object({ latitude, longitude });
const boundsSchema = z.object({
  north: latitude,
  south: latitude,
  east: longitude,
  west: longitude,
});
const name = z.string().trim().min(1);
const landmark = pointSchema.extend({ name, placeId: name, regionName: name });
const placeSchema = z.discriminatedUnion("type", [
  landmark.extend({ type: z.literal("university") }),
  landmark.extend({
    type: z.literal("subway"),
    // 구 서버의 키 누락은 노선 미확인([])과 구별한다.
    lines: z.array(z.string().regex(/\S/)).optional(),
  }),
  z
    .object({
      type: z.literal("region"),
      // name:전체지역명은 검색용 식별자다. 행정 코드로 변환하지 않는다.
      regionCode: name,
      boundsSource: z.literal("rooms").optional(),
      name,
      fullName: name,
      bounds: boundsSchema,
      center: pointSchema,
    })
    .refine(({ boundsSource, bounds: { north, south, east, west } }) => {
      // 매물 분포는 한 점 또는 선일 수 있다. 지도 조회 경계에는 재사용하지 않는다.
      return boundsSource === "rooms"
        ? north >= south && east >= west
        : north > south && east > west;
    }),
]);

export const placeSearchSchema = z.object({
  items: z.array(placeSchema),
  partial: z.boolean(),
  providerLimited: z.boolean(),
  unavailableSources: z.array(z.enum(["university", "subway", "region"])),
});

export type PlaceSearchDto = z.infer<typeof placeSearchSchema>;

export const placeSuggestionsSchema = z.object({
  schemaVersion: z.literal(1),
  catalogVersion: name,
  validForMs: z.number().int().positive().max(60_000),
  complete: z.boolean(),
  items: z.array(z.intersection(placeSchema, z.object({ aliases: z.array(name) }))),
});
