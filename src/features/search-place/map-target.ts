import { z } from "zod";

import type { DistrictFallback } from "@/domains/room";
import { ROUTES } from "@/shared/config";

import type { Candidate } from "./candidates";

export function placeMapHref(place: Candidate | DistrictFallback) {
  const params = new URLSearchParams();
  if (place.type === "region" || place.type === "districtFallback") {
    if (place.type === "region") {
      for (const [key, value] of Object.entries(place.bounds)) params.set(key, String(value));
    }
    params.set(
      "region",
      place.type === "region" ? place.fullName : place.sido + " " + place.sigungu,
    );
  } else {
    params.set("place", place.name);
    params.set("lat", String(place.latitude));
    params.set("lng", String(place.longitude));
  }
  return ROUTES.roomMap + "?" + params.toString();
}

const name = z.string().trim().min(1).max(100);
const coordinate = z
  .string()
  .trim()
  .regex(/^-?\d+(?:\.\d+)?$/)
  .transform(Number);
const latitude = coordinate.pipe(z.number().min(-90).max(90));
const longitude = coordinate.pipe(z.number().min(-180).max(180));
const regionBounds = z
  .object({
    north: latitude,
    south: latitude,
    east: longitude,
    west: longitude,
  })
  .refine(({ north, south, east, west }) => north > south && east > west);
const landmark = z.object({
  name,
  latitude,
  longitude,
});

export function readMapTarget(params: URLSearchParams) {
  const region = name.safeParse(params.get("region"));
  if (region.success) {
    const parsed = regionBounds.safeParse(Object.fromEntries(params));
    if (parsed.success) {
      const bounds = parsed.data;
      const center = {
        latitude: (bounds.north + bounds.south) / 2,
        longitude: (bounds.east + bounds.west) / 2,
      };
      return { type: "area" as const, fullName: region.data, bounds, center };
    }
    // 이전 링크는 지역명만 있어 주소 조회로 이동한다.
    return { type: "region" as const, fullName: region.data };
  }
  const point = landmark.safeParse({
    name: params.get("place"),
    latitude: params.get("lat"),
    longitude: params.get("lng"),
  });
  if (!point.success) return null;
  const { name: label, latitude, longitude } = point.data;
  return { type: "landmark" as const, label, center: { latitude, longitude } };
}
