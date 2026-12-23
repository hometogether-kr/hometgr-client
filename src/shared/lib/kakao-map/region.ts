import { z } from "zod";

import { loadKakaoMaps } from "./sdk";

const aliases = new Map<string, string>([
  ["서울특별시", "서울"],
  ["부산광역시", "부산"],
  ["대구광역시", "대구"],
  ["인천광역시", "인천"],
  ["광주광역시", "광주"],
  ["대전광역시", "대전"],
  ["울산광역시", "울산"],
  ["세종특별자치시", "세종"],
  ["경기도", "경기"],
  ["강원특별자치도", "강원"],
  ["충청북도", "충북"],
  ["충청남도", "충남"],
  ["전북특별자치도", "전북"],
  ["전라남도", "전남"],
  ["경상북도", "경북"],
  ["경상남도", "경남"],
  ["제주특별자치도", "제주"],
]);
for (const short of aliases.values()) aliases.set(short, short);
aliases.set("강원도", "강원");
aliases.set("전라북도", "전북");
aliases.set("제주도", "제주");

function normalize(name: string) {
  const [sido, ...district] = name.normalize("NFC").trim().split(/\s+/u);
  const province = aliases.get(sido);
  if (!province || !district.length || !/[시군구]$/.test(district.join(""))) return null;
  return province + " " + district.join("");
}

const coordinate = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d+)?$/)
  .transform(Number);
const regionSchema = z.object({
  address_type: z.literal("REGION"),
  address_name: z.string(),
  address: z.object({
    region_1depth_name: z.string(),
    region_2depth_name: z.string(),
    region_3depth_name: z.literal(""),
  }),
  x: coordinate.pipe(z.number().min(124).max(132)),
  y: coordinate.pipe(z.number().min(33).max(39)),
});

interface RegionInput {
  javaScriptKey: string;
  region:
    | { type: "region"; fullName: string }
    | { type: "districtFallback"; sido: string; sigungu: string };
  signal: AbortSignal;
}

/** 선택 시에만 호출한다. SDK는 취소 핸들을 제공하지 않아 취소 후 콜백을 폐기한다. */
export function resolveRegionCenter({
  javaScriptKey,
  region,
  signal,
}: RegionInput): Promise<{ latitude: number; longitude: number }> {
  const query = region.type === "region" ? region.fullName : region.sido + " " + region.sigungu;
  const expected = normalize(query);
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (point?: { latitude: number; longitude: number }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      if (signal.aborted) reject(new DOMException("지역 조회 취소", "AbortError"));
      else if (point) resolve(point);
      else reject(new Error("지역 위치를 확인하지 못했어요. 다시 시도해 주세요."));
    };
    const abort = () => finish();
    const timeout = setTimeout(abort, 20000);
    if (signal.aborted || !expected) return finish();
    signal.addEventListener("abort", abort, { once: true });
    void loadKakaoMaps(javaScriptKey)
      .then((maps) => {
        if (settled) return;
        new maps.services.Geocoder().addressSearch(query, (result, status) => {
          if (settled) return;
          if (status !== maps.services.Status.OK || !Array.isArray(result)) return finish();
          const matches = result.flatMap((row: unknown) => {
            const parsed = regionSchema.safeParse(row);
            if (!parsed.success) return [];
            const { address, address_name, x, y } = parsed.data;
            if (
              normalize(address_name) !== expected ||
              normalize(address.region_1depth_name + " " + address.region_2depth_name) !== expected
            )
              return [];
            return [{ longitude: x, latitude: y }];
          });
          finish(matches.length === 1 ? matches[0] : undefined);
        });
      })
      .catch(abort);
  });
}
