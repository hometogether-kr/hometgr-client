import type { SearchRegion } from "@/domains/region";
import { ROUTES } from "@/shared/config";

export function guestMapHref(region: SearchRegion | null) {
  if (!region) return ROUTES.roomMap;
  const { sido, sigungu } = region;
  return ROUTES.roomMap + "?" + new URLSearchParams({ sido, sigungu }).toString();
}
