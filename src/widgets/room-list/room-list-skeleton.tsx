import { ROOM_GRID_CLASS } from "./room-list-grid";

const SKELETON_COUNT = 8;

function RoomCardSkeleton() {
  return (
    <div>
      <div className="aspect-[365/255] w-full rounded-2xl bg-grayscale-200" />
      <div className="mt-[18px] flex flex-col gap-4 px-1.5">
        <div className="flex flex-col gap-4">
          <div className="h-[13px] w-3/5 rounded bg-grayscale-200" />
          <div className="h-[17px] w-2/5 rounded bg-grayscale-200" />
        </div>
        <div className="h-[25px] w-4/5 rounded bg-grayscale-200" />
        <div className="h-[10px] w-1/2 rounded bg-grayscale-200" />
        <div className="h-[11px] w-1/3 rounded bg-grayscale-200" />
      </div>
    </div>
  );
}

/**
 * 매물 목록 스켈레톤
 *
 * 실제 카드와 같은 그리드·크기로 8장을 깔아 레이아웃 이동을 줄입니다.
 * 스크린리더에는 로딩 중임만 알리고 개별 자리표시자는 숨깁니다.
 */
export function RoomListSkeleton({ withToolbar = true }: { withToolbar?: boolean } = {}) {
  return (
    <div
      aria-busy="true"
      aria-hidden="true"
      className={`${ROOM_GRID_CLASS} animate-pulse ${withToolbar ? "pt-[52px]" : ""}`}
    >
      {Array.from({ length: SKELETON_COUNT }, (_, index) => (
        <RoomCardSkeleton key={index} />
      ))}
    </div>
  );
}
