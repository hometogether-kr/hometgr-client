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
// 서울 캠퍼스와 병원, 역의 공개 주소로 후보를 만든다. 매물 검색 범위는 구 단위다.
// jusome.com/universities/seoul, 노원·동대문구청 병원 목록, 고려대 안암병원, life.ttpk.co.kr/subway
function landmarks(kind: Place["kind"], entries: [string, string][]): Place[] {
  return entries.map(([name, address]) => ({
    id: kind + "-" + name,
    kind,
    name,
    address: "서울 " + address,
    district: address.split(" ")[0],
  }));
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
  ...landmarks("학교", [
    ["서울대학교", "관악구 관악로 1"],
    ["연세대학교", "서대문구 연세로 50"],
    ["고려대학교", "성북구 안암로 145"],
    ["성균관대학교", "종로구 성균관로 25-2"],
    ["한양대학교", "성동구 왕십리로 222"],
    ["중앙대학교", "동작구 흑석로 84"],
    ["경희대학교", "동대문구 경희대로 26"],
    ["이화여자대학교", "서대문구 이화여대길 52"],
    ["서강대학교", "마포구 백범로 35"],
    ["홍익대학교", "마포구 와우산로 94"],
    ["건국대학교", "광진구 능동로 120"],
    ["동국대학교", "중구 필동로1길 30"],
    ["국민대학교", "성북구 정릉로 77"],
    ["숙명여자대학교", "용산구 청파로47길 100"],
    ["숭실대학교", "동작구 상도로 369"],
    ["명지대학교", "서대문구 거북골로 34"],
    ["삼육대학교", "노원구 화랑로 815"],
    ["가톨릭대학교", "종로구 창경궁로 296-12"],
    ["서울시립대학교", "동대문구 서울시립대로 163"],
    ["세종대학교", "광진구 능동로 209"],
    ["한국외국어대학교", "동대문구 이문로 107"],
    ["서울교육대학교", "서초구 서초중앙로 96"],
    ["한국체육대학교", "송파구 양재대로 1239"],
    ["동덕여자대학교", "성북구 화랑로13길 60"],
    ["서울여자대학교", "노원구 화랑로 621"],
    ["광운대학교", "노원구 광운로 20"],
    ["상명대학교", "종로구 홍지문2길 20"],
    ["한성대학교", "성북구 삼선교로16길 116"],
    ["한국예술종합학교", "성북구 화랑로32길 146-37"],
    ["감리교신학대학교", "서대문구 독립문로 56"],
    ["덕성여자대학교", "도봉구 삼양로144길 33"],
    ["서경대학교", "성북구 서경로 124"],
    ["서울기독대학교", "은평구 갈현로4길 26-2"],
    ["성공회대학교", "구로구 연동로 320"],
    ["성신여자대학교", "성북구 보문로34다길 2"],
    ["장로회신학대학교", "광진구 광장로5길 25-1"],
    ["총신대학교", "동작구 사당로 143"],
    ["추계예술대학교", "서대문구 북아현로11가길 7"],
    ["서울한영대학교", "구로구 경인로 290-42"],
    ["한국방송통신대학교", "종로구 대학로 86"],
    ["강서대학교", "강서구 까치산로24길 47"],
    ["육군사관학교", "노원구 화랑로 574"],
    ["서일대학교", "중랑구 용마산로90길 28"],
  ]),
  ...landmarks("직장", [
    ["노원을지대학교병원", "노원구 한글비석로 68"],
    ["인제대학교 상계백병원", "노원구 동일로 1342"],
    ["원자력병원", "노원구 노원로 75"],
    ["고려대학교 안암병원", "성북구 고려대로 73"],
    ["삼육서울병원", "동대문구 망우로 82"],
    ["서울성심병원", "동대문구 왕산로 259"],
  ]),
  ...landmarks("역", [
    ["광운대역", "노원구 석계로 98-2"],
    ["노원역", "노원구 상계로 69-1"],
    ["마들역", "노원구 동일로 지하 1530-1"],
    ["불암산역", "노원구 상계로 305"],
    ["상계역", "노원구 상계로 182"],
    ["석계역", "노원구 화랑로 341"],
    ["수락산역", "노원구 동일로 지하 1662"],
    ["월계역", "노원구 월계로53길 40"],
    ["중계역", "노원구 동일로 지하 1308-1"],
    ["태릉입구역", "노원구 동일로 지하 992-1"],
    ["하계역", "노원구 동일로 지하 1196"],
    ["화랑대역", "노원구 화랑로 지하 510"],
    ["고려대역", "성북구 종암로 지하 1"],
    ["길음역", "성북구 동소문로 지하 248"],
    ["돌곶이역", "성북구 화랑로 지하 243"],
    ["보문역", "성북구 보문로 지하 116"],
    ["상월곡역", "성북구 화랑로 지하 157"],
    ["성신여대입구역", "성북구 동소문로 지하 102"],
    ["안암역", "성북구 고려대로 지하 89"],
    ["월곡역", "성북구 월곡로 지하 107"],
    ["한성대입구역", "성북구 삼선교로 지하 1"],
  ]),
];
const aliases = new Map([
  ["서울과기대", "서울과학기술대"],
  ["한국외대", "한국외국어대"],
  ["외대", "한국외국어대"],
  ["고대", "고려대"],
  ["홍대", "홍익대"],
  ["이대", "이화여자대"],
  ["한예종", "한국예술종합학교"],
]);
function normalized(value: string) {
  return value.replace(/\s/g, "").replace("여자대", "여대").replace("대학교", "대");
}
export function suggestions(word: string) {
  const input = word.replace(/^서울(?:특별시|시)?\s+/, "").replace(/\s/g, "");
  if (!input) return known.slice(0, 3);
  const key = normalized(aliases.get(input) ?? input);
  const areas = SEARCH_REGIONS.map((r) => districtPlace(r.name));
  const hoods = Object.keys(positions)
    .filter(
      (v) =>
        v.includes(" ") &&
        (v.split(" ")[1].startsWith(key) ||
          normalized(v) === key ||
          "서울" + normalized(v) === key),
    )
    .map((v) => ({
      ...districtPlace(v.split(" ")[0]),
      name: v.split(" ")[1],
      address: "서울특별시 " + v,
      id: "seoul-" + v,
    }));
  function rank(v: Place) {
    const name = normalized(v.name);
    if (name === key || (v.kind === "지역" && "서울" + name === key)) return 0;
    if (v.kind === "지역" && normalized(v.address).endsWith(key)) return 1;
    if (name.includes(key)) return 2;
    return normalized(v.address).includes(key) ? 3 : 4;
  }
  return [...areas, ...hoods, ...known]
    .map((place) => ({ place, rank: rank(place) }))
    .filter((v) => v.rank < 4)
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 8)
    .map((v) => v.place);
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
