"use client";
import { useQueryClient } from "@tanstack/react-query";
import {
  type KeyboardEvent,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import type { Place } from "@/domains/place";

import { type Candidate, candidateKey, groupsFor, highlightedParts, label } from "./candidates";
import { readRecent, remember, saveRecent } from "./history";
import { SubwayBadge } from "./subway-badge";
import {
  currentSuggestions,
  refreshSuggestions,
  usePlaceSuggestions,
} from "./use-place-suggestions";

import styles from "./search.module.css";

export interface PlaceSearchProps {
  keyword: string;
  onKeywordChange: (value: string) => void;
  onSelect: (place: Place) => void;
  onEmptySearch?: () => void;
  centered?: boolean;
}
function accessibleLabel(place: Candidate) {
  return place.type === "subway" && place.lines.length
    ? place.name + ", " + place.lines.join(", ")
    : label(place);
}
function Highlight({ text, keyword }: { text: string; keyword: string }) {
  const [before, match, after] = highlightedParts(text, keyword);
  return (
    <>
      {before}
      <span className="text-primary-500">{match}</span>
      {after}
    </>
  );
}

export function PlaceSearch({
  keyword,
  onKeywordChange,
  onSelect,
  onEmptySearch,
  centered = false,
}: PlaceSearchProps) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [ime, setIme] = useState(false);
  const { suggestions, error, fetching } = usePlaceSuggestions();
  const composing = useRef(false);
  const input = useRef<HTMLInputElement>(null);
  const clear = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const term = keyword.trim();
  const groups = useMemo(
    () => (open ? groupsFor(term, suggestions?.items ?? [], ime) : []),
    [open, term, suggestions, ime],
  );
  const places = groups.flatMap((group) => group.items);
  const nameCounts = new Map<string, number>();
  for (const place of places) {
    const name = label(place);
    nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
  }
  const keys = term ? places.map(candidateKey) : recent;
  const active = activeKey === null ? -1 : keys.indexOf(activeKey);
  const offsets = groups.map((_, i) =>
    groups.slice(0, i).reduce((sum, g) => sum + g.items.length, 0),
  );
  const count = keys.length;
  function resetSelection() {
    setActiveKey(null);
  }
  function close(restore = false) {
    if (restore) input.current?.focus({ preventScroll: true });
    resetSelection();
    composing.current = false;
    setIme(false);
    setOpen(false);
  }
  function show() {
    if (open) return;
    void refreshSuggestions(client);
    setRecent(readRecent());
    setOpen(true);
  }
  function change(value: string) {
    resetSelection();
    show();
    onKeywordChange(value);
    panel.current?.scrollTo(0, 0);
  }
  function submit(value: string) {
    if (composing.current) return;
    if (!value.trim()) {
      if (onEmptySearch) {
        close();
        onEmptySearch();
      } else input.current?.focus();
      return;
    }
    input.current?.focus();
    change(value);
  }
  function select(place: Candidate) {
    if (suggestions !== currentSuggestions(client)) {
      const latest = currentSuggestions(client)?.items.find(
        (item) => candidateKey(item) === candidateKey(place),
      );
      if (!latest) return;
      place = latest;
    }
    setRecent(remember(label(place)));
    close(true);
    onSelect(place);
  }
  const dismiss = useEffectEvent(() => close());
  useLayoutEffect(() => {
    if (!open) return;
    const anchor = root.current,
      menu = panel.current;
    if (!anchor || !menu) return;
    const viewport = window.visualViewport;
    function position() {
      if (!anchor || !menu) return;
      const rect = anchor.getBoundingClientRect();
      const width = Math.min(1035, (viewport?.width ?? window.innerWidth) - 16);
      const left = centered ? rect.left + (rect.width - width) / 2 : rect.left;
      const top = Math.max(rect.bottom + 8, (viewport?.offsetTop ?? 0) + 8);
      const bottom = (viewport?.height ?? window.innerHeight) + (viewport?.offsetTop ?? 0);
      Object.assign(menu.style, {
        top: top + "px",
        left:
          Math.max(8, Math.min(left, (viewport?.width ?? window.innerWidth) - width - 8)) + "px",
        width: width + "px",
        maxHeight: "max(0px, calc(" + (bottom - top - 8) + "px - env(safe-area-inset-bottom)))",
      });
    }
    function outside(e: Event) {
      if (e.target instanceof Node && !anchor?.contains(e.target) && !menu?.contains(e.target))
        dismiss();
    }
    function focusOut(e: FocusEvent) {
      // blur()처럼 다음 포커스가 없는 경우도 정리한다. 패널 내부 클릭은 유지한다.
      if (
        e.target === input.current &&
        !e.relatedTarget &&
        !anchor?.matches(":active") &&
        !menu?.matches(":active")
      )
        dismiss();
    }
    function fitPanel() {
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const visibleTop = viewport?.offsetTop ?? 0;
      const available = visibleTop + (viewport?.height ?? window.innerHeight) - rect.bottom;
      // 홈 중앙 검색창이 모바일 키보드와 맞닿으면 고정 헤더 아래로 올린다.
      if (centered && available < 260 && rect.top > visibleTop + 64) {
        window.scrollBy({ top: rect.top - visibleTop - 64, behavior: "instant" });
      }
      position();
    }
    fitPanel();
    window.addEventListener("blur", dismiss);
    window.addEventListener("pagehide", dismiss);
    window.addEventListener("resize", fitPanel);
    window.addEventListener("scroll", position, true);
    viewport?.addEventListener("resize", fitPanel);
    viewport?.addEventListener("scroll", position);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    document.addEventListener("focusout", focusOut, true);
    return () => {
      window.removeEventListener("blur", dismiss);
      window.removeEventListener("pagehide", dismiss);
      window.removeEventListener("resize", fitPanel);
      window.removeEventListener("scroll", position, true);
      viewport?.removeEventListener("resize", fitPanel);
      viewport?.removeEventListener("scroll", position);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
      document.removeEventListener("focusout", focusOut, true);
    };
  }, [open, centered]);
  function keyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.nativeEvent.isComposing || composing.current || e.keyCode === 229) return;
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    if (e.key === "Tab" && open && !e.shiftKey && e.target === (clear.current ?? input.current)) {
      const first = panel.current?.querySelector("button");
      if (first) {
        e.preventDefault();
        first.focus();
      }
    }
    if (e.target !== input.current) return;
    if (e.key === "Enter") {
      e.preventDefault();
      if (e.repeat) return;
      if (open && active >= 0 && places[active]) select(places[active]);
      else submit((open && !term && recent[active]) || term);
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        show();
        return;
      }
      if (!count) return;
      const next =
        e.key === "ArrowDown" ? (active + 1) % count : active <= 0 ? count - 1 : active - 1;
      setActiveKey(keys[next]);
      document
        .getElementById(id + "-" + next)
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  return (
    <div ref={root} onKeyDown={keyDown} className="w-full min-w-0">
      <div
        className={`flex h-14 items-center gap-1 rounded-full border-2 bg-[#f4f5f5] pr-3 pl-1 sm:pr-4 sm:pl-3 ${keyword || open ? "border-[#9dc6ff]" : "border-transparent"}`}
      >
        <button
          type="button"
          className={styles.search + " size-9 shrink-0 sm:size-10"}
          aria-label="검색"
          onClick={() => submit(term)}
        />
        <input
          ref={input}
          aria-label="장소 검색"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-haspopup="dialog"
          role="combobox"
          autoComplete="off"
          maxLength={100}
          className="min-w-0 flex-1 text-base font-medium text-[#1c222b] outline-none placeholder:text-[#586477] max-[390px]:placeholder:text-[13px] sm:text-xl"
          placeholder="대학교, 지하철역, 시·군·구를 검색해 보세요"
          value={keyword}
          onFocus={show}
          onClick={show}
          onCompositionStart={() => {
            composing.current = true;
            setIme(true);
            resetSelection();
          }}
          onCompositionEnd={(e) => {
            if (!composing.current) return;
            composing.current = false;
            setIme(false);
            change(e.currentTarget.value);
          }}
          onChange={(e) => change(e.target.value)}
        />
        {keyword && (
          <button
            type="button"
            ref={clear}
            aria-label="입력 지우기"
            className={styles.clear + " h-10 w-[25px] shrink-0"}
            onClick={() => {
              change("");
              input.current?.focus();
            }}
          />
        )}
      </div>
      {open &&
        createPortal(
          <div
            id={id}
            role="dialog"
            aria-label="장소 검색 목록"
            ref={panel}
            className={styles.panel}
          >
            <button
              type="button"
              aria-label="검색 목록 닫기"
              className={styles.close + " absolute top-2 right-2 size-10 rounded-full"}
              onClick={() => close(true)}
            />
            {term && (
              <div className="mb-1 bg-[#f4f5f5] py-3 pr-12 pl-4">
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center rounded-lg px-2 text-base text-[#758194]"
                  onClick={() => submit(term)}
                >
                  <span className="min-w-0 truncate">
                    “<span className="text-primary-500">{term}</span>”
                  </span>
                  <span className="ml-1 shrink-0">검색하기</span>
                  <span className={styles.submit + " size-[22px] shrink-0"} />
                </button>
              </div>
            )}
            <div className="bg-[#f4f5f5] px-4 py-4 text-[#758194]">
              <div className="flex items-center gap-3 px-2 text-[13px] leading-5">
                {recent.length ? (
                  <>
                    최근 검색
                    <button
                      type="button"
                      className="text-primary-500"
                      aria-label="최근 검색 전체 지우기"
                      onClick={() => {
                        setActiveKey(null);
                        setRecent(saveRecent([]));
                        input.current?.focus();
                      }}
                    >
                      지우기
                    </button>
                  </>
                ) : (
                  "최근 검색 없음"
                )}
              </div>
              {recent.length > 0 && (
                <div className="mt-[15px] flex gap-1 overflow-x-auto text-[#586477]">
                  {recent.map((item, index) => (
                    <div key={item} className="flex shrink-0 items-center">
                      <button
                        type="button"
                        className="min-h-[30px] max-w-[60vw] truncate rounded-lg pl-2"
                        id={!term ? id + "-" + index : undefined}
                        data-active={!term && active === index}
                        onClick={() => submit(item)}
                      >
                        <Highlight text={item} keyword={term} />
                      </button>
                      <button
                        type="button"
                        aria-label={item + " 삭제"}
                        className={styles.remove + " size-7 rounded-full"}
                        onClick={() => {
                          setActiveKey(null);
                          setRecent(saveRecent(recent.filter((x) => x !== item)));
                          input.current?.focus();
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div
              role="status"
              className="px-6 text-grayscale-700 [&:has(>p:not(.sr-only),>button)]:py-3"
            >
              {term &&
                !ime &&
                !places.length &&
                (fetching || (!suggestions && !error) ? (
                  <p>검색 중…</p>
                ) : error ? (
                  <>
                    <p>장소 목록을 불러오지 못했어요.</p>
                    <button
                      type="button"
                      className="text-primary-600 underline"
                      onClick={() => void refreshSuggestions(client)}
                    >
                      다시 시도
                    </button>
                  </>
                ) : (
                  <p>검색 결과가 없어요. 다른 검색어를 입력해 주세요.</p>
                ))}
              <span className="sr-only">
                {active >= 0 && (places[active] ? accessibleLabel(places[active]) : recent[active])}
              </span>
            </div>
            {groups.length > 0 && (
              <div className="md:flex">
                {groups.map((group, groupIndex) => (
                  <section key={group.title} className={styles.group + " min-w-0 flex-1 px-4 pb-5"}>
                    <h3 className="flex h-16 items-center gap-1 px-2 text-[13px] text-[#758194]">
                      <span className={styles.icon} data-name={group.title} />
                      {group.title}
                    </h3>
                    {group.items.map((place, position) => {
                      const index = offsets[groupIndex] + position;
                      const region =
                        "regionName" in place && (nameCounts.get(label(place)) ?? 0) > 1
                          ? place.regionName
                          : "";
                      return (
                        <button
                          type="button"
                          key={candidateKey(place)}
                          id={id + "-" + index}
                          data-active={index === active}
                          aria-label={[accessibleLabel(place), region].filter(Boolean).join(", ")}
                          onClick={() => select(place)}
                          className="flex min-h-11 w-full flex-col justify-center gap-2 rounded-lg px-2 py-[11px] text-left leading-[22px] [overflow-wrap:anywhere] has-[span.flex]:py-4"
                        >
                          <span>
                            <Highlight text={label(place)} keyword={term} />
                            {region && " · " + region}
                          </span>
                          {place.type === "subway" && place.lines.length > 0 && (
                            <span className="flex max-w-full flex-wrap gap-1">
                              {place.lines.map((line) => (
                                <SubwayBadge key={line} line={line} />
                              ))}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </section>
                ))}
              </div>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
