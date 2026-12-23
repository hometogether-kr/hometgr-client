import type { Place, PlaceSearchResult } from "@/domains/place";
import type { DistrictFallback } from "@/domains/room";

export type Candidate = Place | DistrictFallback;
export function normalize(value: string) {
  return value.normalize("NFC").replace(/\s+/gu, "").toLowerCase();
}
export function label(place: Candidate) {
  switch (place.type) {
    case "region":
      return place.fullName;
    case "districtFallback":
      return place.label;
    default:
      return place.name;
  }
}
// 공급처가 환승역을 노선별 장소로 나눠 줄 수 있다. 대표 위치와 노선 순서는 응답 순서를 따른다.
function mergeTransfers(items: Place[]) {
  const stations = new Map<string, Extract<Place, { type: "subway" }>>();
  const merged: Place[] = [];
  for (const item of items) {
    if (item.type !== "subway" || !item.lines.length) {
      merged.push(item);
      continue;
    }
    const key = JSON.stringify([normalize(item.regionName), normalize(item.name)]);
    const first = stations.get(key);
    if (first) {
      first.lines = [...new Set([...first.lines, ...item.lines])];
    } else {
      const station = { ...item };
      stations.set(key, station);
      merged.push(station);
    }
  }
  return merged;
}

export function groupsFor(
  value: string,
  result: PlaceSearchResult | null,
  districts: readonly DistrictFallback[],
) {
  const query = normalize(value);
  if (!query) return [];
  const university: Candidate[] = [],
    subway: Candidate[] = [],
    region: Candidate[] = [],
    exact: Candidate[] = [];
  for (const item of [...mergeTransfers(result?.items ?? []), ...districts]) {
    if (item.type === "region" || item.type === "districtFallback") {
      const names = (
        item.type === "region"
          ? [item.name, item.fullName]
          : [item.sigungu, item.sido + item.sigungu, item.label]
      ).map(normalize);
      if (names.includes(query)) exact.push(item);
      if (names.some((name) => name.includes(query))) region.push(item);
    } else if (
      normalize(item.name).includes(query) ||
      (item.type === "subway" &&
        item.lines.some((line) => normalize(item.name + line).includes(query)))
    ) {
      // 지역 공급 장애 중 '노원구'를 '노원구청역' 등으로 대체하지 않는다.
      if (
        result?.unavailableSources.includes("region") &&
        /[시군구]$/u.test(query) &&
        normalize(item.name).includes(query + "청")
      )
        continue;
      if (item.type === "subway") subway.push(item);
      else university.push(item);
    }
  }
  const groups = exact.length
    ? [{ title: "지역", items: exact }]
    : [
        { title: "대학교", items: university },
        { title: "지하철역", items: subway },
        { title: "지역", items: region },
      ];
  return groups.filter((group) => group.items.length);
}

export function highlightedParts(text: string, value: string) {
  const query = normalize(value);
  const normalized = text.normalize("NFC");
  const start = normalize(normalized).indexOf(query);
  if (!query || start < 0) return [normalized, "", ""];
  let offset = 0,
    from = 0;
  for (const [index, char] of normalized.split("").entries()) {
    if (/\s/u.test(char)) continue;
    if (offset === start) from = index;
    offset += char.toLowerCase().length;
    if (offset >= start + query.length)
      return [
        normalized.slice(0, from),
        normalized.slice(from, index + 1),
        normalized.slice(index + 1),
      ];
  }
  return [normalized, "", ""];
}
