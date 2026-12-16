"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";

import { SEARCH_REGIONS } from "@/domains/region";
import { GENDER_PREFERENCE_OPTIONS, LivingCover, ROOM_TYPE_OPTIONS } from "@/domains/room";
import { getKakaoMapJavaScriptKey, ROUTES } from "@/shared/config";
import { useGuestDesktop } from "@/shared/lib/use-guest-desktop";

import { districtPlace, lookupPlaces, regionPoint, suggestions } from "../model/places";
import {
  assess,
  discoverySchema,
  hrefFor,
  interpret,
  keyword,
  labels,
  lifestyle,
  type Place,
  readSearch,
  type Search,
} from "../model/search";
import { useRooms } from "../model/use-rooms";
import { statuses } from "./room";

import s from "./search.module.css";

export const resumeKey = "ht-discovery-v1";
const subscribe = () => () => {};
function stored() {
  try {
    return sessionStorage.getItem(resumeKey);
  } catch {
    return null;
  }
}
export function Resume({ desktop = false }: { desktop?: boolean } = {}) {
  const value = useSyncExternalStore(subscribe, stored, () => null);
  const q = value?.startsWith("/rooms?") ? readSearch(value) : undefined;
  return (
    <div className={s.resume}>
      {q && (
        <div>
          <b>찾고 있던 조건</b>
          <p>{Object.values(labels(q)).join(" · ") || "서비스 전체 지역"}</p>
        </div>
      )}
      <div>
        <Link className={s.primary} href={q ? hrefFor(q) : "/rooms"}>
          {desktop ? "방 찾기" : q ? "검색 이어보기" : "지도에서 방 찾기"}
        </Link>
        <a
          className={s.text}
          href="https://pf.kakao.com/_BKlhX/chat"
          target="_blank"
          rel="noopener noreferrer"
        >
          {desktop ? "상담하기" : "궁금한 점 상담하기"}
        </a>
      </div>
    </div>
  );
}
export function Chips({ query, onChange }: { query: Search; onChange: (q: Search) => void }) {
  return (
    <div className={s.chips}>
      {Object.entries(labels(query)).map(([field, text]) => (
        <button
          key={field}
          type="button"
          onClick={() => onChange({ ...query, [field]: undefined })}
          aria-label={text + " 삭제"}
        >
          {text}　×
        </button>
      ))}
    </div>
  );
}
function SearchPreview({ draft }: { draft: Search }) {
  const desktop = useGuestDesktop();
  const result = useRooms(draft, !!readSearch(hrefFor(draft)));
  const preview = result.data
    ?.filter((room) => {
      const check = assess(room, draft, regionPoint(room.neighborhood));
      return !check.different.length && !check.unknown.length;
    })
    .slice(0, 2);
  return preview?.length ? (
    <div className={s.preview}>
      <b>조건에 맞는 방 미리보기</b>
      {preview.map((room) =>
        desktop ? (
          <Link
            key={room.id}
            className={s.peek}
            prefetch={false}
            href={
              ROUTES.roomDetail(room.id) +
              "?" +
              new URLSearchParams({ returnTo: hrefFor({ ...draft, selected: room.id }) }).toString()
            }
          >
            <span>
              <LivingCover room={room} />
            </span>
            {room.buildingName} · {statuses[room.availability]}
          </Link>
        ) : (
          <div key={room.id}>
            {room.buildingName} · {statuses[room.availability]}
          </div>
        ),
      )}
    </div>
  ) : null;
}

export function SearchBox({
  hero = false,
  desktopHero = false,
  initial,
  onApply,
  onCancel,
  collapsed,
}: {
  hero?: boolean;
  desktopHero?: boolean;
  collapsed?: boolean;
  initial?: Search;
  onApply?: (value: Search) => void;
  onCancel?: () => void;
}) {
  const id = useId(),
    router = useRouter();
  const [open, show] = useState(!!initial && !collapsed);
  const [input, setInput] = useState("");
  const [draft, setDraft] = useState<Search>(initial ?? {});
  const [word, setWord] = useState("");
  const [selected, choose] = useState<Place>();
  const [composing, compose] = useState(false);
  const [message, tell] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const key = getKakaoMapJavaScriptKey();
  const term = keyword(input);
  useEffect(() => {
    if (composing) return;
    const timer = setTimeout(() => setWord(term), 280);
    return () => clearTimeout(timer);
  }, [term, composing]);
  const places = useQuery({
    queryKey: ["discovery", "places", word],
    queryFn: () => lookupPlaces(word, key ?? ""),
    enabled: !!(key && open && !composing && word.length >= 2 && word === term),
    retry: false,
    staleTime: 300000,
  });
  const local = suggestions(term);
  const choices = [
    ...local,
    ...(word === term ? (places.data ?? []) : []).filter(
      (v) => !local.some((p) => p.name === v.name && p.district === v.district),
    ),
  ].slice(0, 10);
  function edit(text: string) {
    setInput(text);
    tell("");
    show(true);
    choose(undefined);
    setDraft({ ...initial, ...interpret(text) });
  }
  function pick(place: Place) {
    choose(place);
    tell("");
    setDraft({ ...draft, place, area: undefined });
  }
  function close() {
    show(false);
    setInput("");
    choose(undefined);
    setDraft(initial ?? {});
    tell("");
    onCancel?.();
  }
  function apply() {
    if (!open && !desktopHero) {
      show(true);
      ref.current?.focus();
      return;
    }
    if (term && !selected) {
      tell("장소 후보를 선택하거나 검색어를 바꿔 주세요.");
      return;
    }
    if (!Object.keys(labels(draft)).length && input.trim() && !selected) {
      tell("인식한 조건이 없어요. 장소나 생활조건을 다시 입력해 주세요.");
      return;
    }
    const q = { ...draft, page: undefined, selected: undefined };
    if (!readSearch(hrefFor(q))) {
      tell("입주일과 퇴실일, 거주기간을 확인해 주세요.");
      return;
    }
    if (onApply) {
      onApply(q);
      show(false);
    } else router.push(hrefFor(q));
  }
  return (
    <div
      className={desktopHero ? s.search + " " + s.desktopHero : s.search}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.nativeEvent.isComposing) close();
      }}
    >
      {hero && <label htmlFor={id}>어디에서 살고 싶으세요?</label>}
      <form
        className={hero ? s.column : s.bar}
        onSubmit={(event) => {
          event.preventDefault();
          if (!composing) apply();
        }}
      >
        <div className={s.input}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            aria-hidden
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
          >
            <circle cx={10} cy={10} r={6} />
            <path d="m15 15 6 6" />
          </svg>
          <input
            id={id}
            ref={ref}
            value={input}
            type="search"
            aria-label="학교·직장·역 이름이나 원하는 생활조건을 입력하세요."
            placeholder={
              desktopHero ? "학교·직장·지역 또는 생활조건" : "학교·직장·역 또는 생활조건"
            }
            maxLength={120}
            onChange={(e) => edit(e.target.value)}
            onFocus={() => show(true)}
            onCompositionStart={() => compose(true)}
            onCompositionEnd={(e) => {
              compose(false);
              edit(e.currentTarget.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229))
                e.preventDefault();
            }}
          />
        </div>
        <button className={s.primary}>
          {desktopHero ? "방 찾기" : hero || initial ? "지도에서 방 찾기" : "지도에서 더 찾아보기"}
        </button>
      </form>
      {hero && !open && (
        <button
          type="button"
          className={s.example}
          onClick={() => {
            edit("서울과기대 근처, 주방을 쓸 수 있는 방");
            ref.current?.focus();
          }}
        >
          예: 서울과기대 근처, 주방을 쓸 수 있는 방
        </button>
      )}
      {open && (
        <div className={s.suggest}>
          <div className={s.line}>
            <b>{selected ? "선택한 장소" : "어디를 기준으로 찾을까요?"}</b>
            <button onClick={close}>닫기</button>
          </div>
          {!selected && (!input || term) && (
            <div className={s.choices}>
              {choices.map((v) => (
                <button type="button" key={v.id} onClick={() => pick(v)}>
                  <b>{v.name}</b> · {v.kind}
                  <br />
                  <small>{v.address}</small>
                </button>
              ))}
              {term &&
                !choices.length &&
                (places.isFetching || term !== word ? (
                  <p role="status">장소를 찾고 있어요.</p>
                ) : (
                  <>
                    <p role="status">
                      일치하는 장소가 없어요. 동 이름을 입력하거나 구를 선택해 주세요.
                    </p>
                    <select
                      aria-label="서울 지역 직접 선택"
                      value=""
                      onChange={(e) => {
                        const region = SEARCH_REGIONS.find((r) => r.name === e.target.value);
                        if (region) pick(districtPlace(region.name));
                      }}
                    >
                      <option value="" disabled>
                        서울 지역 직접 선택
                      </option>
                      {SEARCH_REGIONS.map((r) => (
                        <option key={r.sigungu} value={r.name}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </>
                ))}
            </div>
          )}
          {selected && (
            <div>
              {selected.kind} · {selected.address}
            </div>
          )}
          {!input && (
            <button
              className={s.example}
              onClick={() => edit("서울과기대 근처, 주방을 쓸 수 있는 방")}
            >
              서울과기대 근처, 주방을 쓸 수 있는 방
            </button>
          )}
          {Object.keys(labels(draft)).length > 0 && (
            <>
              <b>현재 선택한 조건</b>
              <Chips
                query={draft}
                onChange={(q) => {
                  setDraft(q);
                  if (!q.place && selected) {
                    choose(undefined);
                    setInput("");
                  }
                }}
              />
              <p>
                표시된 조건만 적용해요.{" "}
                {draft.place
                  ? "검색은 공개된 지역 기준이에요."
                  : "장소를 고르지 않으면 전체 지역을 검색해요."}
              </p>
              <SearchPreview draft={draft} />
            </>
          )}
          {message && <div role="alert">{message}</div>}
          <button className={s.primary} onClick={apply}>
            {Object.keys(labels(draft)).length ? "이 조건으로 결과 보기" : "전체 지역의 방 보기"}
          </button>
        </div>
      )}
    </div>
  );
}

export function Filters({
  startAt,
  query,
  onApply,
  onClose,
}: {
  query: Search;
  onApply: (q: Search) => void;
  onClose: () => void;
  startAt?: "schedule" | "life";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, update] = useState(query);
  const [error, warn] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    if (startAt) dialog?.querySelector<HTMLElement>(`[data-target="${startAt}"]`)?.focus();
    return () => dialog?.close();
  }, [startAt]);
  function patch(value: Partial<Search>) {
    update({ ...draft, ...value });
    warn("");
  }
  return (
    <dialog ref={ref} aria-labelledby="edit-title" className={s.modal} onCancel={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const value = discoverySchema.safeParse(
            Object.fromEntries(new URL(hrefFor(draft), "https://app.invalid").searchParams),
          );
          if (!value.success) {
            warn("퇴실일은 입주일 이후로 설정하고 입력한 조건을 확인해 주세요.");
            return;
          }
          onApply(value.data);
        }}
      >
        <div className={s.line}>
          <h2 id="edit-title">
            내 생활에 맞게
            <br />
            조건을 바꿔보세요.
          </h2>
          <button type="button" onClick={onClose}>
            닫기
          </button>
        </div>
        <p>적용을 누르면 선택한 조건으로 검색해요.</p>
        <div className={s.fields}>
          <label>
            입주 희망일
            <input
              type="date"
              data-target="schedule"
              value={draft.moveIn ?? ""}
              onChange={(e) => patch({ moveIn: e.target.value || undefined })}
            />
          </label>
          <label>
            퇴실 희망일
            <input
              type="date"
              min={draft.moveIn}
              value={draft.moveOut ?? ""}
              onChange={(e) => patch({ moveOut: e.target.value || undefined })}
            />
          </label>
          <label>
            희망 거주기간 (개월)
            <input
              type="number"
              min="1"
              max="120"
              value={draft.months ?? ""}
              onChange={(e) => patch({ months: e.target.value ? +e.target.value : undefined })}
            />
          </label>
          <label>
            월세 상한 (만원)
            <input
              type="number"
              step="0.01"
              min="0"
              max="100000"
              value={draft.rent == null ? "" : draft.rent / 10000}
              onChange={(e) =>
                patch({ rent: e.target.value ? Math.round(+e.target.value * 10000) : undefined })
              }
            />
          </label>
          <label>
            월세+관리비 상한 (만원)
            <input
              type="number"
              step="0.01"
              min="0"
              max="100000"
              value={draft.total == null ? "" : draft.total / 10000}
              onChange={(e) =>
                patch({ total: e.target.value ? Math.round(+e.target.value * 10000) : undefined })
              }
            />
          </label>
          <label>
            건물 유형
            <select
              value={draft.type ?? ""}
              onChange={(e) =>
                patch({ type: ROOM_TYPE_OPTIONS.find((v) => v.value === e.target.value)?.value })
              }
            >
              <option value="">전체</option>
              {ROOM_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            전용 성별
            <select
              value={draft.gender ?? ""}
              onChange={(e) =>
                patch({
                  gender: GENDER_PREFERENCE_OPTIONS.find((v) => v.value === e.target.value)?.value,
                })
              }
            >
              <option value="">전체</option>
              {GENDER_PREFERENCE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            주방 사용
            <select
              data-target="life"
              value={draft.cook ?? ""}
              onChange={(e) => {
                const v = e.target.value;
                patch({ cook: v === "free" || v === "light" || v === "any" ? v : undefined });
              }}
            >
              <option value="">전체</option>
              <option value="any">주방 조리 가능</option>
              <option value="free">자유 조리</option>
              <option value="light">간단 조리 가능</option>
            </select>
          </label>
        </div>
        <b>생활조건</b>
        {(
          [
            ["bath", "전용 욕실"],
            ["walk", "도보 접근 희망"],
            ["late", "늦은 귀가"],
          ] as const
        ).map(([key, name]) => (
          <div className={s.line} key={key}>
            {name}
            <button
              type="button"
              className={s.secondary}
              aria-label={name}
              aria-pressed={!!draft[key]}
              onClick={() => patch({ [key]: draft[key] ? undefined : "1" })}
            >
              {draft[key] ? "선택됨 ✓" : "선택하기"}
            </button>
          </div>
        ))}
        <button type="button" className={s.text} onClick={() => patch(lifestyle)}>
          생활조건 초기화
        </button>
        <p>생활규칙, 실제 이동 경로와 퇴실 일정은 확인이 필요해요.</p>
        {error && <div role="alert">{error}</div>}
        <button className={s.primary}>이 조건으로 결과 보기</button>
        <button type="button" className={s.secondary} onClick={onClose}>
          변경 취소
        </button>
      </form>
    </dialog>
  );
}
