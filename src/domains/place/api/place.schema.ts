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
    lines: z.array(name),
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
    .refine(
      ({ center, bounds: { north, south, east, west } }) =>
        north > south &&
        east > west &&
        center.latitude >= south &&
        center.latitude <= north &&
        center.longitude >= west &&
        center.longitude <= east,
    ),
]);

export const placeSuggestionsSchema = z.object({
  schemaVersion: z.literal(1),
  catalogVersion: name,
  items: z.array(placeSchema),
});

export type PlaceSuggestionsDto = z.infer<typeof placeSuggestionsSchema>;
