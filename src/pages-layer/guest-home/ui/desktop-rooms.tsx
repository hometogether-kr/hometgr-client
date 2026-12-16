"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import type { Room } from "@/domains/room";
import { LivingCover } from "@/domains/room";
import { Filters, hrefFor, useRooms } from "@/features/discover-rooms";
import { ROUTES } from "@/shared/config";
import { Icon } from "@/shared/ui/icons";

import s from "./desktop.module.css";

function shortlist(rooms: Room[] = []) {
  const available = rooms.filter(
    (room) => room.availability === "immediate" || room.availability === "scheduled",
  );
  const priority = (room: Room) =>
    Number(!!room.apartment) * 2 + Number(Boolean(room.livingRoomUrl));
  return available.sort((a, b) => priority(b) - priority(a)).slice(0, 3);
}
function detail(room: Room) {
  return (
    ROUTES.roomDetail(room.id) +
    "?" +
    new URLSearchParams({ returnTo: hrefFor({ selected: room.id }) }).toString()
  );
}
function facilities(room?: Room) {
  const cooking =
    room?.cooking && { free: "자유 조리", light: "간단 조리", none: "조리 불가" }[room.cooking];
  const bath = room?.privateBath == null ? null : room.privateBath ? "전용 욕실" : "공용 욕실";
  return [cooking, bath].filter(Boolean).join(" · ");
}
export function ProfileRules() {
  const { data } = useRooms({});
  const [room] = shortlist(data);
  const rows = [
    ["동거 구성", "함께 사는 분과 인원"],
    ["개인방", "잠금장치와 출입 원칙"],
    ["주방·욕실", facilities(room) || "조리 범위와 욕실 이용 방식"],
    ["생활시간", "귀가 시간과 미리 정할 약속"],
  ];
  return (
    <section id="profile-rules" className={s.profile}>
      <div>
        <h2 id="people">
          함께 지낼 분과
          <br />
          생활규칙을 미리 확인하세요.
        </h2>
        <p>
          집의 이용 기준을 먼저 확인하고,
          <br /> 필요한 내용은 입주 전에 함께 정리해요.
        </p>
        <Link
          prefetch={false}
          href={room ? detail(room) + "#living" : "#listings"}
          className={s.primary}
        >
          프로필·생활규칙 보기
          <Icon name="arrow_forward" size={20} />
        </Link>
      </div>
      <div className={s.rulePanel}>
        <header>
          <Icon name="person" size={32} />
          <div>
            <h3>호스트 프로필</h3>
            <p>{room?.buildingName || "집별 상세 정보"}</p>
          </div>
        </header>
        <dl>
          {rows.map(([title, body]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
function won(value?: number | null) {
  return value == null ? "확인 필요" : value.toLocaleString("ko-KR") + "원";
}
function Listing({ room }: { room: Room }) {
  return (
    <Link prefetch={false} className={s.listing} href={detail(room)}>
      <div className={s.picture}>
        <LivingCover room={room} />
      </div>
      <div className={s.status}>
        <b>{room.availability === "immediate" ? "입주 가능" : "입주 예정"}</b>
        {room.availableFrom?.replaceAll("-", ". ")}
        <span>최소 {room.minStay ? room.minStay + "개월" : "기간 확인 필요"}</span>
      </div>
      <h3>{room.buildingName}</h3>
      {room.neighborhood &&
        !room.buildingName.includes(room.neighborhood.split(" ").at(-1) ?? "") && (
          <p>{room.neighborhood}</p>
        )}
      <p>
        {room.privateRoom ? "개인방" : "방 유형 확인 필요"} · 동거 구성
        {facilities(room) ? " 상세 확인 · " + facilities(room) : " 및 주방·욕실은 상세에서 확인"}
      </p>
      <div className={s.price}>
        <strong>월세 {won(room.monthlyRent)}</strong> · 관리비 {won(room.maintenance)}
      </div>
      <p>보증금 {won(room.deposit)} · 공과금과 초기 비용 확인 필요</p>
      <span className={s.more}>
        상세보기 <Icon name="arrow_forward" size={18} />
      </span>
    </Link>
  );
}
export function DesktopListings() {
  const { data, error, refetch } = useRooms({});
  const rooms = shortlist(data);
  const router = useRouter();
  const [filter, edit] = useState<"schedule" | "life">();
  return (
    <section id="listings">
      <h2 id="rooms">지금 살펴볼 수 있는 방</h2>
      <div className={s.filters}>
        <button
          onClick={() =>
            document.querySelector<HTMLInputElement>("#hero input[type=search]")?.focus()
          }
        >
          <Icon name="location_on" size={20} />
          지역·학교
        </button>
        <button onClick={() => edit("schedule")}>
          <Icon name="calendar_month" size={20} />
          입주 일정
        </button>
        <button onClick={() => edit("life")}>
          <Icon name="tune" size={20} />
          생활조건
        </button>
      </div>
      {filter && (
        <Filters
          query={{}}
          startAt={filter}
          onClose={() => edit(undefined)}
          onApply={(q) => {
            edit(undefined);
            router.push(hrefFor(q));
          }}
        />
      )}
      {error ? (
        <p role="alert">
          방 정보를 불러오지 못했어요. <button onClick={() => void refetch()}>다시 시도</button>
        </p>
      ) : !data ? (
        <p role="status">공개된 방을 불러오고 있어요.</p>
      ) : rooms.length ? (
        <div className={s.three}>
          {rooms.map((room) => (
            <Listing key={room.id} room={room} />
          ))}
        </div>
      ) : (
        <p>현재 입주 가능하거나 예정된 방이 없어요.</p>
      )}
      <Link className={s.outline} href={hrefFor({ view: "map" })}>
        <Icon name="map" size={22} />
        지도에서 방 찾기
      </Link>
    </section>
  );
}
