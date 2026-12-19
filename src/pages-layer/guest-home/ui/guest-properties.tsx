"use client";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { fetchRooms, RoomCard, roomQueryKeys } from "@/domains/room";
import {
  buildRoomFilterUrl,
  EMPTY_ROOM_FILTER,
  getRoomRegionFilter,
  serializeRoomFilter,
  toRoomListQuery,
  useRoomFilterRegions,
} from "@/features/filter-rooms";
import { ROUTES } from "@/shared/config";
import { ROOM_CONTAINER_CLASS, ROOM_GRID_CLASS, RoomListSkeleton } from "@/widgets/room-list";

import s from "./web.module.css";

export function GuestProperties() {
  const regions = useRoomFilterRegions();
  const [district, setDistrict] = useState("");
  const region = regions.data?.find((item) => item.sigungu === district);
  const filter = { ...EMPTY_ROOM_FILTER, ...getRoomRegionFilter(region ?? null) };
  const query = useQuery({
    queryKey: roomQueryKeys.home(serializeRoomFilter(filter)),
    queryFn: ({ signal }) => fetchRooms(toRoomListQuery(filter), signal),
    staleTime: 0,
    refetchOnMount: "always",
  });
  return (
    <section
      className={`${s.properties} ${ROOM_CONTAINER_CLASS}`}
      id="guest-properties"
      aria-labelledby="guest-properties-title"
    >
      <div className={s.row}>
        <h2 id="guest-properties-title">신규 매물</h2>
        <button className={s.primary} type="button" disabled title="지도 서비스 준비 중">
          <Image src="/images/guest-web/map.svg" width={21} height={21} alt="" />
          지도로 보기
        </button>
      </div>
      <div className={s.row}>
        <select
          aria-label="매물 지역"
          value={region?.sigungu ?? ""}
          onChange={(event) => setDistrict(event.target.value)}
          disabled={!regions.data?.length}
        >
          <option value="">지역별 · 전체</option>
          {regions.data?.map((item) => (
            <option value={item.sigungu} key={item.sigungu}>
              {item.name}
            </option>
          ))}
        </select>
        <Link href={buildRoomFilterUrl(filter)}>매물 전체 보기 ›</Link>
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
      {query.isPending ? (
        <div role="status" aria-label="매물을 불러오고 있어요">
          <RoomListSkeleton withToolbar={false} />
        </div>
      ) : query.isError ? (
        <div className="py-16 text-center" role="alert">
          매물을 불러오지 못했어요.{" "}
          <button
            type="button"
            className="underline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            다시 시도
          </button>
        </div>
      ) : query.data.rooms.length ? (
        <ul className={ROOM_GRID_CLASS}>
          {query.data.rooms.map((room) => (
            <RoomCard key={room.id} room={room} href={ROUTES.roomDetail(room.id)} />
          ))}
        </ul>
      ) : (
        <p role="status" className="py-16 text-center">
          등록된 매물이 없습니다.
        </p>
      )}
    </section>
  );
}
