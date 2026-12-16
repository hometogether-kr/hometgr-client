import { z } from "zod";

import { SEARCH_REGIONS } from "@/domains/region";
import { loadKakaoMaps } from "@/shared/lib/kakao-map";

import centers from "./centers.json";
import { type Place, placeSchema } from "./search";

// JUSO 서울 2015. 동·구의 대표점이며 개별 건물 위치가 아니다. 출처 및 라이선스는 map-notice.txt 참조.
const positions: Record<string, { latitude: number; longitude: number }> = centers;
export function regionPoint(location: string) {
  const name = location.replace(/^서울(?:특별시|시)?\s+/, "").trim();
  return Object.hasOwn(positions, name) ? positions[name] : undefined;
}
export function districtPlace(district: string): Place {
  return {
    name: district,
    district,
    address: "서울특별시 " + district,
    id: "seoul-" + district,
    kind: "지역",
  };
}
const known: Place[] = [
  {
    kind: "학교",
    name: "서울과학기술대학교",
    id: "seoultech",
    address: "서울 노원구 공릉로 232",
    district: "노원구",
  },
  {
    kind: "직장",
    name: "서울의료원",
    id: "seoulmc",
    address: "서울 중랑구 신내로 156",
    district: "중랑구",
  },
  {
    kind: "역",
    name: "공릉역",
    id: "gongneung-7",
    address: "서울 노원구 · 7호선",
    district: "노원구",
  },
];
export function suggestions(word: string) {
  const key = word.replace(/\s/g, "").replace("서울과기대", "서울과학기술대");
  if (!key) return known;
  const areas = SEARCH_REGIONS.map((r) => districtPlace(r.name));
  const hoods = Object.keys(positions)
    .filter((v) => v.includes(" ") && v.split(" ")[1].startsWith(key))
    .map((v) => ({
      ...districtPlace(v.split(" ")[0]),
      name: v.split(" ")[1],
      address: "서울특별시 " + v,
      id: "seoul-" + v,
    }));
  return [...known, ...areas, ...hoods]
    .filter((v) => v.name.includes(key) || v.address.replace(/\s/g, "").includes(key))
    .slice(0, 8);
}

const kakaoPlace = z.object({
  id: z.string(),
  place_name: z.string(),
  category_group_code: z.string(),
  address_name: z.string(),
  road_address_name: z.string(),
  x: z.coerce.number(),
  y: z.coerce.number(),
});
type Lookup = new () => {
  keywordSearch: (
    query: string,
    cb: (response: unknown, status: string) => void,
    options: { size: number },
  ) => void;
};
export async function lookupPlaces(word: string, key: string) {
  const sdk = await loadKakaoMaps(key);
  const places = z
    .custom<Lookup>((v) => typeof v === "function")
    .parse(Reflect.get(sdk.services, "Places"));
  return new Promise<Place[]>((resolve, reject) => {
    new places().keywordSearch(
      word,
      (data, status) => {
        if (status === "ZERO_RESULT") {
          resolve([]);
          return;
        }
        const result = z.array(kakaoPlace).safeParse(data);
        if (!result.success || status !== sdk.services.Status.OK) {
          reject(new Error("장소 검색 오류"));
          return;
        }
        resolve(
          result.data.flatMap((p) => {
            const [city, district] = p.address_name.split(" ");
            if (!city.startsWith("서울") || !district) return [];
            const candidate = placeSchema.safeParse({
              name: p.place_name,
              district,
              address: p.road_address_name || p.address_name,
              id: "kakao-" + p.id,
              lat: p.y,
              lng: p.x,
              kind:
                p.category_group_code === "SC4"
                  ? "학교"
                  : p.category_group_code === "SW8"
                    ? "역"
                    : "직장",
            });
            return candidate.success ? [candidate.data] : [];
          }),
        );
      },
      { size: 8 },
    );
  });
}
