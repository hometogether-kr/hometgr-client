import { z } from "zod";

import type { Room } from "@/domains/room";

const short = z.string().trim().min(1).max(90);
export const placeSchema = z.object({
  id: short,
  name: short,
  kind: z.enum(["학교", "직장", "역", "지역"]),
  address: short,
  district: short,
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});
export type Place = z.infer<typeof placeSchema>;
const flag = z.literal("1").optional();
const date = z.iso.date().optional();
const bounds = z
  .tuple([
    z.number().min(-90).max(90),
    z.number().min(-180).max(180),
    z.number().min(-90).max(90),
    z.number().min(-180).max(180),
  ])
  .refine(([s, w, n, e]) => s < n && w < e);
export type Bounds = z.infer<typeof bounds>;
const json = z
  .string()
  .max(600)
  .transform((text, ctx) => {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "검색 조건을 읽지 못했어요." });
      return z.NEVER;
    }
  });
export const discoverySchema = z
  .object({
    place: json.pipe(placeSchema).optional(),
    area: json.pipe(bounds).optional(),
    moveIn: date,
    moveOut: date,
    months: z.coerce.number().int().min(1).max(120).optional(),
    bath: flag,
    cook: z.enum(["free", "light", "any"]).optional(),
    walk: flag,
    late: flag,
    rent: z.coerce.number().int().min(0).max(1e9).optional(),
    total: z.coerce.number().int().min(0).max(1e9).optional(),
    gender: z.enum(["male", "female", "any"]).optional(),
    type: z.enum(["apartment", "officetel", "shareHouse", "detachedHouse", "other"]).optional(),
    sort: z.enum(["rentAsc", "depositAsc", "moveInAsc", "latest"]).optional(),
    view: z.enum(["map", "list"]).optional(),
    selected: z.uuid().optional(),
    page: z.coerce.number().int().positive().max(10000).optional(),
  })
  .refine(({ moveIn, moveOut }) => !moveIn || !moveOut || moveOut > moveIn);
export type Search = z.infer<typeof discoverySchema>;
export function hrefFor(q: Search) {
  const p = new URLSearchParams();
  for (const [key, v] of Object.entries(q))
    if (v !== undefined)
      p.set(
        key,
        typeof v === "object"
          ? JSON.stringify(key === "place" ? placeSchema.parse(v) : v)
          : String(v),
      );
  p.sort();
  return "/rooms" + (p.size ? "?" + p.toString() : "");
}
export function readSearch(href: string) {
  return discoverySchema.safeParse(
    Object.fromEntries(new URL(href, "https://app.invalid").searchParams),
  ).data;
}
export const lifestyle = { bath: undefined, cook: undefined, walk: undefined, late: undefined };
export const cookNames = { free: "자유 조리", light: "간단 조리 가능", any: "주방 조리 가능" };
export function labels(q: Search) {
  const names: Partial<Record<keyof Search, string>> = {};
  if (q.place) names.place = q.place.name;
  if (q.area) names.area = "지도 범위";
  if (q.moveIn) names.moveIn = q.moveIn + " 입주 희망";
  if (q.moveOut) names.moveOut = q.moveOut + " 퇴실 희망";
  if (q.months) names.months = q.months + "개월";
  if (q.bath) names.bath = "전용 욕실";
  if (q.cook) names.cook = cookNames[q.cook];
  if (q.walk) names.walk = "도보 희망";
  if (q.late) names.late = "늦은 귀가";
  if (q.rent !== undefined) names.rent = "월세 " + q.rent.toLocaleString("ko-KR") + "원 이하";
  if (q.total !== undefined)
    names.total = "월세+관리비 " + q.total.toLocaleString("ko-KR") + "원 이하";
  if (q.type)
    names.type = {
      apartment: "아파트",
      officetel: "오피스텔",
      shareHouse: "셰어하우스",
      detachedHouse: "단독 주택",
      other: "기타",
    }[q.type];
  if (q.gender)
    names.gender = { female: "여성 전용", male: "남성 전용", any: "성별 무관" }[q.gender];
  return names;
}

function futureDate(month: number, day: number, now: Date, year?: number) {
  let y = year ?? now.getUTCFullYear();
  if (!year && Date.UTC(y, month - 1, day) < Date.UTC(y, now.getUTCMonth(), now.getUTCDate())) y++;
  return z.iso
    .date()
    .safeParse([y, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-")).data;
}
export function interpret(input: string, now = new Date(Date.now() + 9 * 3600_000)) {
  const text = input.replace(/\s|,/g, "");
  const result: Search = {};
  if (
    /(?:전용|개인|단독)(?:화장실|욕실)|(?:욕실|화장실)(?:전용|혼자|단독)/.test(text) &&
    !/(?:욕실|화장실)(?:은|이)?(?:필요없|없어도|상관없)/.test(text)
  )
    result.bath = "1";
  if (
    /주방|조리|취사|요리/.test(text) &&
    !/(?:주방|조리|취사|요리)(?:는|가)?(?:필요없|안해|안함|없이|불가)/.test(text)
  )
    result.cook = /자유|마음껏/.test(text) ? "free" : /간단|가벼운/.test(text) ? "light" : "any";
  if (/걸어|걷기|도보/.test(text)) result.walk = "1";
  if (/늦.*(?:귀가|들어)|야간귀가|통금없|귀가.*늦/.test(text)) result.late = "1";
  const term = text.match(/(\d{1,3})개월/);
  if (term && +term[1] > 0 && +term[1] <= 120) result.months = +term[1];
  if (/다음학기/.test(text)) {
    const m = now.getUTCMonth() + 1;
    result.moveIn = futureDate(
      m < 3 || m >= 9 ? 3 : 9,
      1,
      now,
      now.getUTCFullYear() + (m >= 9 ? 1 : 0),
    );
  }
  const dates = [
    ...text.matchAll(/(?:(20\d\d)[년./-])?(\d{1,2})[월./-](\d{1,2})일?(까지|퇴실|퇴거)?/g),
  ];
  for (const d of dates) {
    const value = futureDate(+d[2], +d[3], now, d[1] ? +d[1] : undefined);
    if (value) result[d[4] || d !== dates[0] ? "moveOut" : "moveIn"] = value;
  }
  if (!dates.length) {
    const month = text.match(/(\d{1,2})월(?:부터|입주)/);
    if (month) result.moveIn = futureDate(+month[1], 1, now);
  }
  for (const b of text.matchAll(
    /(월세|월|관리비포함|월고정비|월총액|예산)?(\d+(?:\.\d+)?)(만(?:원)?|원)(이하|까지|이내|미만)?/g,
  )) {
    if (
      /보증금.{0,2}$/.test(text.slice(0, b.index)) ||
      /^(이상|부터)/.test(text.slice(b.index + b[0].length))
    )
      continue;
    const val = Math.round(+b[2] * (b[3] === "원" ? 1 : 10000)) - (b[4] === "미만" ? 1 : 0);
    if (val >= 0 && val <= 1e9)
      result[
        /관리비포함|고정비|총액/.test(b[1] ?? "") || /관리비포함/.test(text) ? "total" : "rent"
      ] = val;
  }
  return result;
}

export function keyword(input: string) {
  return input
    .trim()
    .split(/(?:근처|주변|인근|까지|에서|가까|부근|으로|,|학교명)/)[0]
    .replace(
      /(?:\s|^)(?:전용|혼자|개인|주방|월세|월\s*\d|늦|도보|걸어|다음|통금|자유|간단|요리|취사|욕실|화장실|조리|예산|관리비|\d).*/,
      "",
    )
    .trim()
    .slice(0, 55);
}

export interface Result {
  room: Room;
  different: string[];
  unknown: string[];
}
export function assess(
  room: Room,
  q: Search,
  point?: { latitude: number; longitude: number },
): Result {
  const different: string[] = [],
    unknown: string[] = [];
  if (q.area) {
    const [s, w, n, e] = q.area;
    if (!point) unknown.push("지도 위치");
    else if (point.latitude < s || point.latitude > n || point.longitude < w || point.longitude > e)
      different.push("지도 범위 밖");
  } else if (q.place) {
    if (!room.neighborhood) unknown.push("지역");
    else if (!room.neighborhood.split(" ").includes(q.place.district))
      different.push(q.place.district + " 외 지역");
  }
  if (
    !q.area &&
    q.place?.kind === "지역" &&
    q.place.name.endsWith("동") &&
    !different.length &&
    room.neighborhood
  ) {
    if (room.neighborhood.endsWith("구")) unknown.push("동");
    else if (!room.neighborhood.endsWith(" " + q.place.name))
      different.push(q.place.name + " 외 지역");
  }
  if (q.bath) {
    if (room.privateBath == null) unknown.push("전용 욕실");
    else if (!room.privateBath) different.push("공용 욕실");
  }
  if (q.cook) {
    if (!room.cooking) unknown.push("조리 범위");
    else if (room.cooking === "none") different.push("조리 불가");
    else if (q.cook === "free" && room.cooking === "light") different.push("간단 조리만 가능");
  }
  if (q.walk) unknown.push("도보 경로");
  if (q.late) unknown.push("귀가 규칙");
  if (q.moveOut) unknown.push("퇴실 일정");
  if (q.total !== undefined) {
    if (room.monthlyRent == null || room.maintenance == null) unknown.push("월세·관리비");
    else if (room.monthlyRent + room.maintenance > q.total) different.push("월세·관리비 예산 초과");
  }
  return { room, different, unknown };
}
export function note({ different, unknown }: Result) {
  return [different.join(" · "), unknown.length ? unknown.join(" · ") + " 확인 필요" : ""]
    .filter(Boolean)
    .join(" / ");
}
