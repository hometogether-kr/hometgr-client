"use client";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { z } from "zod";

import { ROOM_SORT_LABEL, ROOM_SORTS } from "@/domains/room";

import { regionPoint } from "../model/places";
import { assess, hrefFor, type Result, type Search } from "../model/search";
import { useFacilityCheck, useRooms } from "../model/use-rooms";
import { type Camera, RegionMap } from "./region-map";
import { RoomLink } from "./room";
import { Chips, Filters, resumeKey, SearchBox } from "./search-box";

import s from "./search.module.css";

const scrollSchema = z.object({
  key: z.string(),
  scroll: z.number().nonnegative(),
  y: z.number().nonnegative(),
  camera: z
    .object({ x: z.number().finite(), y: z.number().finite(), span: z.number().min(330).max(5200) })
    .optional(),
});
const positionKey = "ht-discovery-position";
function readPosition(key: string) {
  try {
    const stored = scrollSchema.safeParse(
      JSON.parse(sessionStorage.getItem(positionKey) ?? "null"),
    ).data;
    if (stored?.key === key) return stored;
  } catch {
    /* 저장소 이용 불가 시 URL만 사용 */
  }
}
function remember(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* 검색과 탐색은 계속 가능 */
  }
}
export function Results({ initial }: { initial: Search }) {
  const [query, update] = useState(initial);
  const [edit, open] = useState<"filters" | "place" | null>(null);
  const [camera, setCamera] = useState<Camera>();
  const list = useRef<HTMLDivElement>(null),
    scroll = useRef(0);
  const { data, error, refetch, isPending } = useRooms(query);
  const href = hrefFor(query);
  const view = query.view ?? "map";
  const range = query.area
    ? "선택한 지도 영역"
    : query.place?.kind === "지역"
      ? query.place.name
      : (query.place?.district ?? "서비스 전체 지역");
  const facilities = useFacilityCheck(data ?? [], query);
  const rows = facilities.rooms.map((room) => assess(room, query, regionPoint(room.neighborhood)));
  const matches = rows.filter((r) => !r.different.length && !r.unknown.length);
  const pending = rows.filter((r) => !r.different.length && r.unknown.length);
  const others = rows.filter((r) => r.different.length);
  const results = [...matches, ...pending, ...others];
  const selected = results.find((r) => r.room.id === query.selected);
  const first = selected ?? results[0];
  const now = matches.filter((r) => r.room.availability === "immediate").length;
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (!data || restored.current) return;
    const pos = readPosition(href);
    if (!pos) {
      restored.current = true;
      return;
    }
    const frame = requestAnimationFrame(() => {
      restored.current = true;
      setCamera(pos.camera);
      scroll.current = pos.scroll;
      if (list.current) list.current.scrollTop = pos.scroll;
      window.scrollTo({ top: pos.y, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [data, href]);
  useEffect(() => {
    if (href !== "/rooms") remember(resumeKey, href);
  }, [href]);
  function replace(next: Search) {
    update(next);
    const url = hrefFor(next);
    window.history.replaceState(null, "", url);
    remember(resumeKey, url);
  }
  function apply(next: Search) {
    if (next.place?.id !== query.place?.id && !next.area) setCamera(undefined);
    replace({ ...next, selected: undefined, page: undefined });
    open(null);
    if (list.current) list.current.scrollTop = 0;
    scroll.current = 0;
  }
  function visit(id: string) {
    const next = { ...query, selected: id };
    remember(
      positionKey,
      JSON.stringify({
        key: hrefFor(next),
        scroll: list.current?.scrollTop ?? 0,
        y: window.scrollY,
        camera,
      }),
    );
    if (query.selected !== id) replace(next);
  }
  function pick(id: string) {
    replace({ ...query, selected: id });
    const el = document.getElementById("room-card-" + id);
    if (el && list.current && list.current.clientHeight)
      list.current.scrollTop +=
        el.getBoundingClientRect().top - list.current.getBoundingClientRect().top;
  }
  function toggle() {
    const before = view === "list" ? window.scrollY : (list.current?.scrollTop ?? 0);
    replace({ ...query, view: view === "map" ? "list" : "map" });
    requestAnimationFrame(() => {
      if (list.current) {
        const prev = scroll.current;
        scroll.current = before;
        if (view === "map") {
          window.scrollTo({
            top: prev || list.current.getBoundingClientRect().top + window.scrollY - 94,
            behavior: "instant",
          });
        } else {
          list.current.scrollTop = prev;
          list.current.parentElement?.scrollIntoView({ block: "center" });
        }
      }
    });
  }
  function group(title: string, items: Result[]) {
    if (!items.length) return null;
    return (
      <div className={s.group}>
        <h2>
          {title} {items.length}
        </h2>
        {items.map((result) => (
          <RoomLink
            key={result.room.id}
            room={result.room}
            result={result}
            query={query}
            onVisit={visit}
            small={view === "map"}
          />
        ))}
      </div>
    );
  }
  return (
    <main id="search" className={s.results}>
      {edit === "place" ? (
        <SearchBox initial={query} onApply={apply} onCancel={() => open(null)} />
      ) : (
        <>
          <div className={s.line}>
            <div>
              <p>찾는 장소{query.place ? " · " + query.place.kind : ""}</p>
              <h1>{query.place?.name ?? "서비스 전체 지역"}</h1>
            </div>
            <button className={s.secondary} onClick={() => open("place")}>
              {query.place ? "장소 바꾸기" : "장소 검색"}
            </button>
          </div>
          {query.place && (
            <p>
              {query.place.address} · {query.area ? "지도 범위 기준" : range + " 기준"}
            </p>
          )}
          {!query.place && <SearchBox key={href} initial={query} collapsed onApply={apply} />}
        </>
      )}
      <div className={s.actions}>
        {["조건", "입주일", "거주기간"].map((t) => (
          <button key={t} className={s.secondary} onClick={() => open("filters")}>
            {t}
          </button>
        ))}
        <button
          className={s.text}
          onClick={() => {
            apply({});
            setCamera(undefined);
          }}
        >
          처음부터 새로 검색
        </button>
      </div>
      {edit === "filters" && <Filters query={query} onClose={() => open(null)} onApply={apply} />}
      <Chips query={query} onChange={apply} />
      <div className={s.summary}>
        <span>
          입주 희망일<b>{query.moveIn ?? "입주일 미정"}</b>
        </span>
        <span>
          희망 기간<b>{query.months ? query.months + "개월" : "거주기간 미정"}</b>
        </span>
        <span>
          검색 범위
          <b>{range}</b>
        </span>
      </div>
      {error ? (
        <div role="alert">
          방을 불러오지 못했어요.{" "}
          <button className={s.secondary} onClick={() => void refetch()}>
            다시 불러오기
          </button>
        </div>
      ) : isPending ? (
        <p role="status">방을 찾고 있어요.</p>
      ) : (
        <>
          <div className={s.line}>
            <b aria-live="polite">
              조건 일치 {matches.length}개 · 지금 입주 가능 {now}개
            </b>
            <div className={s.controls}>
              <select
                aria-label="정렬"
                value={query.sort ?? "latest"}
                onChange={(e) =>
                  apply({ ...query, sort: ROOM_SORTS.find((v) => v === e.target.value) })
                }
              >
                {ROOM_SORTS.map((key) => (
                  <option key={key} value={key}>
                    {ROOM_SORT_LABEL[key]}
                  </option>
                ))}
              </select>
              <button className={s.secondary} onClick={toggle}>
                {view === "map" ? "목록 보기" : "지도 보기"}
              </button>
            </div>
          </div>
          {facilities.visible && (
            <div className={s.line}>
              <p>
                {facilities.member
                  ? facilities.failed
                    ? "생활조건을 불러오지 못했어요. 다시 시도해 주세요."
                    : "확인되지 않은 주방·욕실은 일치 건수에서 제외해요."
                  : "주방·욕실은 로그인 후 회원에게 공개된 상세 정보로 확인할 수 있어요."}
              </p>
              {facilities.member && facilities.remaining > 0 && (
                <button
                  className={s.secondary}
                  disabled={facilities.busy}
                  onClick={facilities.check}
                >
                  {facilities.busy
                    ? "확인 중…"
                    : "주방·욕실 대조하기 · " + Math.min(5, facilities.remaining) + "개"}
                </button>
              )}
            </div>
          )}
          {!now && (
            <p role="status">
              지금 입주 가능한 일치 매물이 없어요.{" "}
              {pending.length > 0
                ? "확인이 필요한 방은 따로 표시했어요."
                : "희망 조건을 바꾸거나 다른 지역을 찾아보세요."}
            </p>
          )}
          {view === "map" && (
            <p className={s.mapNote}>
              핀은 실제 건물 대신 공개 지역을 표시해요. 점선은 조건이 다르거나 확인이 필요한
              방이에요. 여러 방이 있는 핀은 누를 때마다 다음 방을 보여줘요.
            </p>
          )}
          <div className={s.layout} data-view={view}>
            <div ref={list} className={s.list}>
              {group("조건에 맞는 방", matches)}
              {group("확인이 필요한 방", pending)}
              {group("다른 조건의 방", others)}
            </div>
            {view === "map" && (
              <>
                <RegionMap
                  rooms={results}
                  query={query}
                  camera={camera}
                  setCamera={setCamera}
                  onSelect={pick}
                  onSearch={(area) => apply({ ...query, area })}
                />
                <div className={s.selected}>
                  {first && (
                    <RoomLink
                      panel
                      room={first.room}
                      result={first}
                      query={query}
                      small
                      onVisit={visit}
                    />
                  )}
                  <button className={s.secondary} onClick={toggle}>
                    목록에서 모든 결과 보기
                  </button>
                </div>
              </>
            )}
          </div>
          {!results.length && (
            <Link
              className={s.text}
              href="https://pf.kakao.com/_BKlhX/chat"
              target="_blank"
              rel="noopener noreferrer"
            >
              원하는 지역 상담하기
            </Link>
          )}
        </>
      )}
    </main>
  );
}
