import { type Place, stationName } from "@/domains/place";
export type Candidate = Place;
export function normalize(value: string) {
  return value.normalize("NFC").replace(/\s+/gu, "").toLowerCase();
}
export function label(place: Candidate) {
  switch (place.type) {
    case "region":
      return place.fullName;
    default:
      return place.name;
  }
}
export function districtKey(value: string) {
  const [province, ...rest] = value.normalize("NFC").trim().split(/\s+/u);
  const short = province
    .replace(/^서울시$/, "서울")
    .replace(/(특별자치도|특별자치시|특별시|광역시|도)$/u, "")
    .replace(/^([충전경])([청라상])([남북])$/u, "$1$3");
  return short + " " + rest.join("");
}

export function candidateKey(place: Candidate) {
  if (place.type === "region") return "region:" + districtKey(place.fullName);
  return place.type + ":" + place.placeId;
}

type Landmark = Exclude<Place, { type: "region" }>;
const hongikLines = new Set(["2호선", "공항철도", "경의중앙선"]);

function locationKey(place: Candidate) {
  if (place.type === "region") return candidateKey(place);
  const name = place.type === "subway" ? stationName(place.name, place.lines) : place.name;
  return JSON.stringify([place.type, districtKey(place.regionName), normalize(name)]);
}

// API sameTransfer와 같은 거리식과 환승역 범위. 대학은 캠퍼스가 달라질 수 있어 더 좁게 잡는다.
function nearby(a: Landmark, b: Landmark) {
  const latitude = (a.latitude - b.latitude) * 111195;
  const longitude =
    (a.longitude - b.longitude) * 111195 * Math.cos(((a.latitude + b.latitude) * Math.PI) / 360);
  const distance = Math.hypot(latitude, longitude);
  if (a.type === "university" || b.type === "university") return distance <= 100;
  const hongik =
    normalize(stationName(a.name, a.lines)) === "홍대입구역" &&
    districtKey(a.regionName) === "서울 마포구" &&
    a.lines.length > 0 &&
    b.lines.length > 0 &&
    [...a.lines, ...b.lines].every((line) => hongikLines.has(line));
  return distance <= (hongik ? 350 : 200);
}

function combine(items: readonly Place[]): readonly Candidate[] {
  const merged: Candidate[] = [];
  const indices = new Map<string, number[]>();
  function append(key: string, place: Candidate) {
    const positions = indices.get(key) ?? [];
    positions.push(merged.length);
    indices.set(key, positions);
    merged.push(place);
  }
  for (const item of items) {
    const key = locationKey(item);
    const positions = indices.get(key);
    if (item.type === "region") {
      if (!positions) append(key, item);
      continue;
    }
    const match = positions?.find((index) => {
      const other = merged[index];
      if (other.type === "region") return false;
      const canMerge =
        item.type === "university" ||
        (other.type === "subway" &&
          item.type === "subway" &&
          other.lines.length > 0 &&
          item.lines.length > 0);
      return canMerge && nearby(other, item);
    });
    if (match === undefined) {
      append(key, item);
      continue;
    }
    const first = merged[match];
    if (first.type === "subway" && item.type === "subway")
      merged[match] = { ...first, lines: [...new Set([...first.lines, ...item.lines])] };
  }
  return merged;
}

export function groupsFor(value: string, suggestions: readonly Place[], composing = false) {
  const query = normalize(value);
  if (!query) return [];
  // 조합 중에는 마지막 받침이 아직 입력되지 않은 ‘광우’도 ‘광운’을 유지한다.
  const jamo = composing && /[가-힣]/u.test(query) ? query.normalize("NFKD") : "";
  const matches = (name: string) =>
    name.includes(query) || (!!jamo && name.normalize("NFD").includes(jamo));
  const university: Candidate[] = [],
    subway: Candidate[] = [],
    region: Candidate[] = [],
    exact: Candidate[] = [];
  for (const item of combine(suggestions)) {
    if (item.type === "region") {
      const names = [item.name, item.fullName].map(normalize);
      if (names.includes(query)) exact.push(item);
      if (names.some(matches)) region.push(item);
    } else if (
      matches(normalize(item.name)) ||
      (item.type === "subway" &&
        item.lines.some((line) => normalize(item.name + line).includes(query)))
    ) {
      if (item.type === "subway") subway.push(item);
      else university.push(item);
    }
  }
  const rank = (place: Candidate) => {
    const name = normalize(label(place));
    return name === query ? 0 : name.startsWith(query) ? 1 : 2;
  };
  for (const items of [university, subway, region]) items.sort((a, b) => rank(a) - rank(b));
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
