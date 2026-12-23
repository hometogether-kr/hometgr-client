"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import type { SearchRegion } from "@/domains/region";
import { fetchRooms, RoomCard, roomQueryKeys } from "@/domains/room";
import {
  buildRoomFilterUrl,
  EMPTY_ROOM_FILTER,
  getRoomRegionFilter,
  type RoomFilter,
  serializeRoomFilter,
  toRoomListQuery,
  useRoomFilterRegions,
} from "@/features/filter-rooms";
import { ROUTES } from "@/shared/config";

import s from "./web.module.css";

function subscribeWidth(notify: () => void) {
  window.addEventListener("resize", notify);
  return () => window.removeEventListener("resize", notify);
}

function visibleCount() {
  if (window.innerWidth >= 1200) return 4;
  if (window.innerWidth >= 960) return 3;
  if (window.innerWidth >= 640) return 2;
  return 1;
}

function ViewAllCard({ href }: { href: string }) {
  return (
    <li>
      <Link href={href} className={s.viewAll}>
        <span aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <Image
              key={i}
              src={`/images/guest-web/explore-${i}.webp`}
              width={66}
              height={66}
              alt=""
            />
          ))}
        </span>
        전체 보기
      </Link>
    </li>
  );
}

function PropertyCarousel({ filter }: { filter: RoomFilter }) {
  const count = useSyncExternalStore(subscribeWidth, visibleCount, () => 4);
  const [offset, setOffset] = useState(0);
  const query = useInfiniteQuery({
    queryKey: roomQueryKeys.home(serializeRoomFilter(filter)),
    queryFn: ({ pageParam, signal }) =>
      fetchRooms(toRoomListQuery({ ...filter, page: pageParam }), signal),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    staleTime: 0,
    refetchOnMount: "always",
  });
  const rooms = query.data?.pages.flatMap((page) => page.rooms) ?? [];
  const step = Math.min(count, 2);
  // 마지막 API 페이지에서만 전체 보기 카드를 한 칸으로 계산한다.
  const end = Math.max(0, rooms.length + (query.hasNextPage ? 0 : 1) - count);
  const start = Math.min(offset, end);
  const visible = rooms.slice(start, start + count);
  const atEnd = !query.hasNextPage && start === end;
  const href = buildRoomFilterUrl(filter);

  async function next() {
    if (start + step > end && query.hasNextPage) {
      const result = await query.fetchNextPage({ cancelRefetch: false });
      if (result.isError) return;
    }
    setOffset(start + step);
  }

  return (
    <div aria-busy={query.isFetchingNextPage}>
      <div className={s.pager}>
        <button
          type="button"
          aria-label="이전 매물"
          disabled={start === 0 || query.isFetchingNextPage}
          onClick={() => setOffset(Math.max(0, (Math.ceil(start / step) - 1) * step))}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="다음 매물"
          disabled={atEnd || query.isFetching || !rooms.length}
          onClick={() => void next()}
        >
          ›
        </button>
      </div>
      <div className="sr-only" role="status">
        {query.isFetchingNextPage
          ? "다음 매물을 불러오고 있어요"
          : visible.length
            ? `매물 ${start + 1}~${start + visible.length}번${atEnd ? ", 전체 보기" : ""}`
            : atEnd && rooms.length
              ? "전체 보기"
              : ""}
      </div>
      {query.isPending ? (
        <div role="status" aria-label="매물을 불러오고 있어요" className={s.roomRow}>
          {Array.from({ length: count }, (_, i) => (
            <div key={i} className={s.placeholder} />
          ))}
        </div>
      ) : rooms.length ? (
        <ul className={s.roomRow}>
          {visible.map((room) => (
            <RoomCard key={room.id} room={room} href={ROUTES.roomDetail(room.id)} />
          ))}
          {atEnd && <ViewAllCard href={href} />}
        </ul>
      ) : (
        !query.isError && (
          <p role="status" className="py-16 text-center">
            등록된 매물이 없습니다.{" "}
            <Link className="text-primary-600 underline" href={href}>
              전체 보기
            </Link>
          </p>
        )
      )}
      {query.isError && (
        <p role="alert" className="py-6 text-center">
          매물을 불러오지 못했어요.{" "}
          <button
            type="button"
            className="underline"
            disabled={query.isFetching}
            onClick={() => void (query.isFetchNextPageError ? next() : query.refetch())}
          >
            다시 시도
          </button>
        </p>
      )}
    </div>
  );
}

export function GuestProperties() {
  const regions = useRoomFilterRegions();
  const [region, setRegion] = useState<SearchRegion | null>(null);
  const [expanded, setExpanded] = useState(false);
  const filter = { ...EMPTY_ROOM_FILTER, ...getRoomRegionFilter(region) };
  const options = [null, ...(regions.data ?? [])];
  return (
    <section
      className={s.properties}
      id="guest-properties"
      aria-labelledby="guest-properties-title"
    >
      <div className={s.row}>
        <h2 id="guest-properties-title">신규 매물</h2>
        <Link
          href={
            region
              ? { pathname: ROUTES.roomMap, query: { sido: region.sido, sigungu: region.sigungu } }
              : ROUTES.roomMap
          }
          prefetch={false}
          className={s.primary}
        >
          <Image src="/images/guest-web/explore-map.svg" width={21} height={21} alt="" />
          지도로 보기
        </Link>
      </div>
      <div className={s.regionBar}>
        <button
          type="button"
          className={s.regionToggle}
          aria-expanded={expanded}
          aria-controls="guest-districts"
          onClick={() => setExpanded(!expanded)}
        >
          지역별
        </button>
        <div
          className={s.districts}
          id="guest-districts"
          role="group"
          aria-label="매물 지역"
          hidden={!expanded}
        >
          {options.map((item) => (
            <button
              type="button"
              key={item?.sigungu ?? "all"}
              aria-pressed={region?.sigungu === item?.sigungu}
              onClick={() => setRegion(item)}
            >
              {item?.name ?? "전체"}
            </button>
          ))}
          {regions.isPending && <span role="status">지역 조회 중</span>}
        </div>
        {!expanded && region && (
          <button
            type="button"
            className={s.selectedRegion}
            aria-label={`${region.name} 선택 해제`}
            onClick={() => setRegion(null)}
          >
            {region.name} ×
          </button>
        )}
      </div>
      {regions.isError && (
        <p role="alert">
          지역을 불러오지 못했어요.{" "}
          <button
            type="button"
            className="underline"
            disabled={regions.isFetching}
            onClick={() => void regions.refetch()}
          >
            지역 다시 시도
          </button>
        </p>
      )}
      <PropertyCarousel key={serializeRoomFilter(filter)} filter={filter} />
    </section>
  );
}
