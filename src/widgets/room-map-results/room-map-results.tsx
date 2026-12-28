"use client";

import { useEffect, useRef } from "react";

import { RoomCard, type RoomMapItem, type RoomMapResponse } from "@/domains/room";

import styles from "./results.module.css";

export interface RoomMapResultsProps {
  response: RoomMapResponse | null;
  pendingItems: readonly RoomMapItem[];
  loading: boolean;
  error: boolean;
  selection: {
    pinKey: string;
    roomIds: readonly string[];
    focusedRoomId: string | null;
  } | null;
  /** 새 핀을 직접 선택할 때만 증가. 복원 시에는 변경하지 않는다. */
  selectionScrollRequestId?: number;
  hasFilters: boolean;
  onNavigate: (id: string) => void;
  getHref: (id: string) => string;
  onClearSelection: () => void;
  onRetry: () => void;
  onResetFilters: () => void;
}

const action =
  "mt-4 min-h-11 rounded-full border border-primary-500 px-4 text-sm font-semibold text-primary-600";

function EmptyResults({ onReset }: { onReset?: () => void }) {
  return (
    <div className="flex flex-col items-center py-8 text-center break-keep">
      <div aria-hidden="true" className={styles.empty}>
        <div className="absolute top-[39px] left-[17px] h-3 w-[38px] rounded-full bg-[#c6c9cd]" />
        <div className="absolute top-[61px] left-[17px] h-3 w-[89px] rounded-full bg-[#c6c9cd]" />
        <div className="absolute top-[83px] left-[17px] h-3 w-[82px] rounded-full bg-[#c6c9cd]" />
        <div className="absolute top-[111px] left-[99px] h-[34px] w-3 -rotate-45 rounded-b-full bg-[#9dc6ff]" />
      </div>
      <h2 className="mt-6 text-xl leading-normal font-bold text-[#1c222b]">
        {onReset ? "조건에 맞는 집을 찾지 못했어요" : "이 지역에는 매물이 없어요"}
      </h2>
      <p className="mt-1 text-sm leading-normal font-semibold text-[#566171]">
        {onReset ? "필터를 바꿔 다른 매물을 찾아보세요" : "지도를 옮기거나 축소해 보세요"}
      </p>
      {onReset && (
        <button className={action} type="button" onClick={onReset}>
          필터 초기화
        </button>
      )}
    </div>
  );
}

export function RoomMapResults({
  response,
  pendingItems,
  loading,
  error,
  selection,
  selectionScrollRequestId,
  hasFilters,
  getHref,
  onNavigate,
  onClearSelection,
  onRetry,
  onResetFilters,
}: RoomMapResultsProps) {
  const list = useRef<HTMLUListElement>(null);
  const lastRequest = useRef(selectionScrollRequestId);
  const ids = new Set(selection?.roomIds);
  const items = response?.items ?? pendingItems;
  const selected = items.filter((room) => ids.has(room.id));
  const first = selected[0];

  useEffect(() => {
    if (lastRequest.current === selectionScrollRequestId) return;
    lastRequest.current = selectionScrollRequestId;
    if (selectionScrollRequestId === undefined || !first) return;
    const card = document.getElementById(`room-card-${first.id}`);
    if (!card || !list.current?.contains(card)) return;
    // 목록 바깥의 페이지나 지도는 움직이지 않는다.
    let container = list.current.parentElement;
    while (container && !/^(auto|scroll)$/.test(getComputedStyle(container).overflowY)) {
      container = container.parentElement;
    }
    if (container) {
      container.scrollTop +=
        card.getBoundingClientRect().top - container.getBoundingClientRect().top - 16;
    }
  }, [selectionScrollRequestId, first]);

  if (error)
    return (
      <div role="alert" className="py-8 text-center">
        매물을 불러오지 못했어요
        <br />
        <button className={action} type="button" onClick={onRetry}>
          다시 시도
        </button>
      </div>
    );
  if (loading && !items.length)
    return (
      <p role="status" className="py-8 text-center">
        매물을 불러오고 있어요
      </p>
    );
  if (!response && !loading) return null;

  const missing = (first?.locationSummary?.count ?? selected.length) - selected.length;
  const zoom = response?.status === "ZOOM_REQUIRED";
  return (
    <section aria-label="지도 매물 목록" className="mx-auto w-full max-w-[578px]">
      <div role="status" className="py-6 text-sm font-semibold text-[#1c222b]">
        {response ? (
          <>
            전체 매물 {response.areaTotal}개 · 일치 {response.total}개
            {zoom ? (
              <p className="mt-4">매물이 많아요. 지도를 확대하거나 필터로 범위를 좁혀 보세요.</p>
            ) : (
              response.truncated &&
              response.areaTotal > 0 && (
                <p className="mt-2">
                  전체 중 {items.length}개만 표시하고 있어요. 지도를 확대해 보세요.
                </p>
              )
            )}
            {!zoom && response.truncated && missing > 0 && (
              <p>선택한 위치에서 {missing}개가 표시되지 않았어요.</p>
            )}
          </>
        ) : (
          <span className="text-primary-600">매물을 불러오고 있어요</span>
        )}
      </div>
      {!zoom &&
        (response?.areaTotal === 0 ? (
          <EmptyResults />
        ) : (
          <>
            {response?.total === 0 && !first && hasFilters && (
              <EmptyResults onReset={onResetFilters} />
            )}
            <ul
              ref={list}
              aria-busy={loading}
              className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,250px),1fr))] gap-x-4 gap-y-8 pb-6"
            >
              {items.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  href={getHref(room.id)}
                  onNavigate={() => onNavigate(room.id)}
                  mapState={{
                    matchesFilter: room.matchesFilter,
                    selected: ids.has(room.id),
                    clearButton: ids.has(room.id) && (
                      <button
                        type="button"
                        aria-label={`${room.buildingName} 위치 선택 해제`}
                        className={`${styles.close} absolute -top-4 -right-4 size-11 rounded-full focus-visible:ring-2 focus-visible:ring-primary-500`}
                        onClick={(event) => {
                          event.currentTarget.parentElement
                            ?.querySelector("a")
                            ?.focus({ preventScroll: true });
                          onClearSelection();
                        }}
                      />
                    ),
                  }}
                />
              ))}
            </ul>
          </>
        ))}
    </section>
  );
}
