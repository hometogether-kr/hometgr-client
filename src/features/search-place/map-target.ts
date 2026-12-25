import { z } from "zod";

import type { DistrictFallback } from "@/domains/room";
import { ROUTES } from "@/shared/config";

import type { Candidate } from "./candidates";

export function placeMapHref(place: Candidate | DistrictFallback) {
  const params = new URLSearchParams();
  if (place.type === "region" || place.type === "districtFallback") {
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
const landmark = z.object({
  name,
  latitude: coordinate.pipe(z.number().min(-90).max(90)),
  longitude: coordinate.pipe(z.number().min(-180).max(180)),
});

export function readMapTarget(params: URLSearchParams) {
  const region = name.safeParse(params.get("region"));
  if (region.success) return { type: "region" as const, fullName: region.data };
  const point = landmark.safeParse({
    name: params.get("place"),
    latitude: params.get("lat"),
    longitude: params.get("lng"),
  });
  if (!point.success) return null;
  const { name: label, latitude, longitude } = point.data;
  return { type: "landmark" as const, label, center: { latitude, longitude } };
}
