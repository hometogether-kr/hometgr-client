import type { Place } from "@/domains/place";

export type Candidate = Place;

export function normalize(value: string) {
  return value.normalize("NFC").replace(/\s+/gu, "").toLowerCase();
}

export function label(place: Candidate) {
  return place.type === "region" ? place.fullName : place.name;
}

export function candidateKey(place: Candidate) {
  return place.type === "region" ? "region:" + place.regionCode : place.type + ":" + place.placeId;
}

export function groupsFor(value: string, suggestions: readonly Place[], composing = false) {
  const query = normalize(value);
  if (!query) return [];
  // 받침 입력 중인 ‘광우’는 조합이 끝날 때까지만 ‘광운’에도 일치한다.
  const jamo = composing && /[가-힣]/u.test(query) ? query.normalize("NFKD") : "";
  function rank(text: string) {
    const name = normalize(text);
    if (name === query) return 0;
    if (name.startsWith(query)) return 1;
    if (name.includes(query) || (jamo && name.normalize("NFD").includes(jamo))) return 2;
    return Infinity;
  }

  // 환승역 통합은 서버가 담당한다. 이름이나 좌표가 비슷해도 서로 다른 ID를 합치지 않는다.
  const buckets = {
    university: { title: "대학교", items: [] as Place[] },
    subway: { title: "지하철역", items: [] as Place[] },
    region: { title: "지역", items: [] as Place[] },
  };
  const ranks = new Map<Place, number>();
  for (const place of suggestions) {
    const score =
      place.type === "region" ? Math.min(rank(place.name), rank(place.fullName)) : rank(place.name);
    if (!Number.isFinite(score)) continue;
    ranks.set(place, score);
    buckets[place.type].items.push(place);
  }
  const compare = (a: Place, b: Place) => (ranks.get(a) ?? Infinity) - (ranks.get(b) ?? Infinity);
  const groups = Object.values(buckets).filter((group) => group.items.length);
  for (const group of groups) group.items.sort(compare);
  return groups.sort((a, b) => compare(a.items[0], b.items[0]));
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
