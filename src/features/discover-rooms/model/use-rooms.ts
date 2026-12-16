import { useInfiniteQuery, useQuery } from "@tanstack/react-query";

import {
  fetchFacilities,
  fetchRooms,
  type Room,
  type RoomListQuery,
  roomQueryKeys,
} from "@/domains/room";
import { useSession } from "@/domains/user";

import type { Search } from "./search";

export function useRooms(q: Search, enabled = true) {
  const filter: Omit<RoomListQuery, "page"> = {
    limit: 100,
    sort: q.sort,
    gender: q.gender,
    buildingType: q.type,
    stayMonths: q.months,
    moveInDate: q.moveIn,
    rentMax: q.rent,
  };
  return useQuery({
    queryKey: [...roomQueryKeys.lists(), "explore", filter],
    enabled,
    queryFn: async ({ signal }) => {
      const all = new Map<string, Room>();
      for (let page = 1; ; page++) {
        const result = await fetchRooms({ ...filter, page }, signal);
        const before = all.size;
        for (const room of result.rooms) all.set(room.id, room);
        if (!result.hasNext) return [...all.values()];
        if (before === all.size) throw new Error("매물 목록을 갱신해 주세요.");
      }
    },
  });
}

// 공개 목록에 없는 조건은 사용자가 확인할 때만 다섯 개씩 대조한다.
export function useFacilityCheck(rooms: Room[], query: Search) {
  const { account } = useSession();
  const requested = !!(query.bath || query.cook);
  const ids = requested
    ? rooms
        .filter((r) => (query.bath && r.privateBath == null) || (query.cook && r.cooking == null))
        .map((r) => r.id)
        .sort()
    : [];
  const lookup = useInfiniteQuery({
    queryKey: [...roomQueryKeys.lists(), "facilities", account?.id, account?.role, ids],
    initialPageParam: 0,
    enabled: false,
    retry: false,
    queryFn: async ({ pageParam, signal }) => {
      const batch = ids.slice(pageParam, pageParam + 5);
      const data = await Promise.allSettled(batch.map((id) => fetchFacilities(id, signal)));
      if (data.every((r) => r.status === "rejected")) throw new Error("공용시설 확인 실패");
      return {
        rows: data.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : [])),
        next: pageParam + batch.length,
      };
    },
    getNextPageParam: (last) => (last.next < ids.length ? last.next : undefined),
  });
  const checked = new Map(
    lookup.data?.pages.flatMap((page) => page.rows).map((row) => [row.id, row]),
  );
  const remaining = ids.length - (lookup.data?.pages.at(-1)?.next ?? 0);
  return {
    rooms: rooms.map((r) => {
      const verified = checked.get(r.id);
      return verified
        ? {
            ...r,
            privateBath: verified.privateBath ?? r.privateBath,
            cooking: verified.cooking ?? r.cooking,
            minStay: verified.minStay ?? r.minStay,
          }
        : r;
    }),
    visible: ids.length > 0,
    member: !!account,
    remaining,
    busy: lookup.isFetching,
    failed: lookup.isError,
    check: () => void lookup.fetchNextPage(),
  };
}
