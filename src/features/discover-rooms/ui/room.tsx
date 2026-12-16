"use client";
import Image from "next/image";
import Link from "next/link";

import { LivingCover, type Room } from "@/domains/room";
import { ROUTES } from "@/shared/config";
import { useGuestDesktop } from "@/shared/lib/use-guest-desktop";

import { hrefFor, note, type Result, type Search } from "../model/search";
import { useRooms } from "../model/use-rooms";

import s from "./search.module.css";
export const statuses = {
  immediate: "입주 가능",
  scheduled: "입주 예정",
  occupied: "입주 완료",
  unknown: "일정 확인",
};
function money(v?: number | null) {
  return v == null ? "확인 필요" : v.toLocaleString("ko-KR") + "원";
}
export function RoomLink({
  room,
  result,
  query,
  onVisit,
  small = false,
  panel = false,
}: {
  room: Room;
  result?: Result;
  query: Search;
  onVisit?: (id: string) => void;
  small?: boolean;
  panel?: boolean;
}) {
  const desktop = useGuestDesktop();
  const href = hrefFor({ ...query, selected: room.id });
  return (
    <Link
      id={(panel ? "panel-" : "room-card-") + room.id}
      className={small ? s.compact : s.card}
      prefetch={false}
      data-current={query.selected === room.id}
      onClick={() => onVisit?.(room.id)}
      href={ROUTES.roomDetail(room.id) + "?" + new URLSearchParams({ returnTo: href }).toString()}
    >
      <div className={s.thumb}>
        {desktop ? (
          <LivingCover room={room} />
        ) : room.thumbnailUrl ? (
          <Image src={room.thumbnailUrl} fill unoptimized alt="" />
        ) : (
          "사진 준비 중"
        )}
      </div>
      <div className={s.info}>
        <span className={s.status} data-state={room.availability}>
          {statuses[room.availability]}
        </span>
        <h3>{room.buildingName}</h3>
        {room.subtitle && <p>{room.subtitle}</p>}
        <p>
          {room.neighborhood} · {room.transitSummary || "이동 경로 확인 필요"}
        </p>
        {result && note(result) && <p className={s.diff}>{note(result)}</p>}
        <strong>
          월세 {money(room.monthlyRent)} · 관리비 {money(room.maintenance)}
        </strong>
        <p>보증금 {money(room.deposit)} · 공과금 및 초기 납부액 확인 필요</p>
        <p>
          {room.availability === "occupied"
            ? "현재 신청 불가 · 다음 입주일 미정"
            : room.availableFrom
              ? "입주 가능일 " + room.availableFrom
              : statuses[room.availability]}{" "}
          · 최소 기간 {room.minStay ? room.minStay + "개월" : "확인 필요"}
        </p>
        <p>
          주방{" "}
          {room.cooking
            ? { free: "자유 조리", light: "간단 조리", none: "조리 불가" }[room.cooking]
            : "확인 필요"}{" "}
          · 욕실 {room.privateBath == null ? "확인 필요" : room.privateBath ? "전용" : "공용"}
        </p>
      </div>
    </Link>
  );
}
export function FeaturedRooms() {
  const { data, error, refetch } = useRooms({});
  if (error)
    return (
      <p role="alert">
        방을 불러오지 못했어요. <button onClick={() => void refetch()}>다시 시도</button>
      </p>
    );
  if (!data) return <p role="status">공개된 방을 불러오고 있어요.</p>;
  if (!data.length)
    return <p>현재 공개된 방이 없어요. 카카오 채널에서 원하는 지역을 알려주세요.</p>;
  const choices = [
    ...new Set([
      ...(["immediate", "scheduled", "occupied"] as const)
        .map((state) => data.find((room) => room.availability === state))
        .filter((item): item is Room => !!item),
      ...data,
    ]),
  ].slice(0, 3);
  return (
    <>
      <p>현재 공개된 방이에요. 위의 생활 예시와 별개의 매물입니다.</p>
      <div className={s.featured}>
        {choices.map((room) => (
          <RoomLink key={room.id} room={room} query={{}} />
        ))}
      </div>
    </>
  );
}
