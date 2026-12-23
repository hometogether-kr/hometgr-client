import type { Point, RoomMapItem } from "@/domains/room";

export interface PinGroup {
  key: string;
  point: Point;
  roomIds: string[];
  priceLabel: string;
  count: number;
  matched: boolean;
}

// 정수 원 문자열에 소수점을 넣어 큰 금액도 반올림하지 않는다.
function inManwon(won: number) {
  const digits = String(won).padStart(5, "0");
  const fraction = digits.slice(-4).replace(/0+$/, "");
  return digits.slice(0, -4) + (fraction ? "." + fraction : "");
}

type PinItem = Pick<
  RoomMapItem,
  "latitude" | "longitude" | "id" | "deposit" | "monthlyRent" | "matchesFilter" | "locationSummary"
>;

export function groupRoomPins(items: readonly PinItem[]): PinGroup[] {
  const groups = new Map<string, PinGroup>();
  for (const item of items) {
    const { latitude, longitude, locationSummary: summary } = item;
    const key = latitude + "," + longitude;
    let group = groups.get(key);
    if (!group) {
      const deposit = summary ? summary.depositKrw : item.deposit;
      const rent = summary ? summary.monthlyRentKrw : item.monthlyRent;
      group = {
        key,
        point: { latitude, longitude },
        roomIds: [],
        priceLabel:
          deposit === null || rent === null
            ? "가격 문의"
            : `월세 ${inManwon(deposit)}/${inManwon(rent)}`,
        count: summary?.count ?? 0,
        matched: summary?.hasMatch ?? false,
      };
      groups.set(key, group);
    }
    group.roomIds.push(item.id);
    group.count = Math.max(group.count, group.roomIds.length);
    group.matched ||= item.matchesFilter;
  }
  return Array.from(groups.values());
}
