"use client";
import Link from "next/link";
import { useRef, useState } from "react";

import { formatPriceKrw, type RoomDetail } from "@/domains/listing";
import { LivingCover, type Room } from "@/domains/room";
import { labels, readSearch } from "@/features/discover-rooms";
import { ROUTES } from "@/shared/config";
import { useGuestDesktop } from "@/shared/lib/use-guest-desktop";

import { KakaoInquiryLink } from "./kakao-inquiry-link";

export function GuestGuide({
  room,
  member,
  publicRoom,
}: {
  room: RoomDetail;
  member: boolean;
  publicRoom?: Room;
}) {
  const facilities = member ? room.facilities : undefined;
  const { price } = room;
  const moveIn =
    publicRoom?.availability === "occupied"
      ? "입주 완료 · 다음 입주일 미정"
      : publicRoom?.availability === "immediate"
        ? "입주 가능"
        : room.moveInLabel || publicRoom?.availableFrom || "확인 필요";
  return (
    <section className="space-y-8 text-base leading-6 break-keep text-grayscale-800">
      <nav className="flex flex-wrap gap-x-6 text-primary-600">
        {[
          ["space", "방과 공간"],
          ["living", "함께 살 사람"],
          ["rules", "생활조건"],
          ["cost", "비용과 일정"],
          ["inquiry", "방문 문의"],
        ].map(([id, title]) => (
          <a key={id} className="py-3 font-semibold" href={"#" + id}>
            {title}
          </a>
        ))}
      </nav>
      <div id="space" className="scroll-mt-24 space-y-3">
        <h2 className="text-2xl font-semibold">방과 공간</h2>
        <p>
          {room.locationSummary || room.addressRegion || "위치 확인 필요"} ·{" "}
          {room.buildingTypeLabel || "주거 형태 확인 필요"}
        </p>
        <p>거실 이용 범위 · {facilities?.living ?? "확인 필요"}</p>
      </div>
      <div id="living" className="scroll-mt-24 space-y-3">
        <h2 className="text-2xl font-semibold">함께 살 분과 생활 방식</h2>
        <p>
          {member && room.household
            ? room.household.residentTypeLabel + " · " + room.household.residentCount + "명"
            : "함께 사는 분과 평소 생활시간, 교류 방식을 확인해 보세요."}
        </p>
        <p>식사나 대화에 늘 함께할 의무는 없어요.</p>
      </div>
      <div id="rules" className="scroll-mt-24 space-y-3">
        <h2 className="text-2xl font-semibold">입주 전에 확인할 생활조건</h2>
        <dl>
          {[
            ["주방 조리", facilities?.kitchen],
            ["욕실", facilities?.bath],
            ["세탁", facilities?.laundry],
            ["냉장고·식기와 청소"],
            ["귀가 시간"],
            ["개인방 출입·잠금장치"],
            ["호스트 반려동물"],
          ].map(([key, v]) => (
            <div
              key={key}
              className="grid grid-cols-[42%_1fr] gap-3 border-b border-grayscale-200 py-3"
            >
              <dt>{key}</dt>
              <dd>{v || "확인 필요"}</dd>
            </div>
          ))}
        </dl>
        <p className="font-semibold">공통 생활규칙</p>
        <p>외부인 방문 불가 · 게스트 반려동물 동반 불가 · 실내 흡연 불가</p>
      </div>
      <div id="cost" className="scroll-mt-24 space-y-3">
        <h2 className="text-2xl font-semibold">매달 내는 금액과 처음 필요한 금액</h2>
        <dl>
          {[
            ["월세", formatPriceKrw(price.monthlyRentKrw)],
            ["관리비", formatPriceKrw(price.maintenanceFeeKrw)],
            ["그 외 필수 고정비", "확인 필요"],
            ["공과금", "포함·별도 여부 확인 필요"],
            ["보증금", formatPriceKrw(price.depositKrw)],
            ["입주 전 필요한 금액", "선납금 등 총액 확인 필요"],
            ["입주 가능일", moveIn],
            ["최소 거주기간", room.minStayMonths ? room.minStayMonths + "개월" : "확인 필요"],
          ].map(([key, v]) => (
            <div
              key={key}
              className="grid grid-cols-[42%_1fr] gap-3 border-b border-grayscale-200 py-3"
            >
              <dt>{key}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function VisitInquiry({
  room,
  publicRoom,
  returnHref,
  occupied,
}: {
  room: RoomDetail;
  publicRoom?: Room;
  returnHref: string;
  occupied: boolean;
}) {
  const desktop = useGuestDesktop();
  const dialog = useRef<HTMLDialogElement>(null);
  const [copied, status] = useState("");
  const query = readSearch(returnHref) ?? {};
  const summary = Object.values(labels(query)).join(" · ");
  const [schedule, setSchedule] = useState("");
  const [today] = useState(() => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10));
  const text = `안녕하세요. ${room.title} 방문 가능 여부를 문의드려요.\n${summary ? "희망 조건은 " + summary + "입니다.\n" : ""}${schedule ? "방문 희망 일정은 " + schedule + "입니다.\n" : ""}`;
  async function copyInquiry(message: string) {
    const field = dialog.current?.querySelector("input");
    if (field && !field.reportValidity()) return;
    try {
      await navigator.clipboard.writeText(message + location.origin + ROUTES.roomDetail(room.id));
      status("문의 내용을 복사했어요.");
    } catch {
      status("위 내용을 직접 선택해 복사해 주세요.");
    }
  }
  return (
    <div id="inquiry" className="flex scroll-mt-24 flex-col gap-3 break-keep">
      <b>{room.title}</b>
      {summary && <p className="text-sm text-grayscale-700">찾던 조건 · {summary}</p>}
      {occupied ? (
        <>
          <p>입주 완료 · 현재 방문 신청이 불가능해요. 다음 입주일은 미정이에요.</p>
          <Link href={returnHref} className="py-3 font-semibold text-primary-600">
            다른 방 찾아보기
          </Link>
        </>
      ) : (
        <>
          <button
            className="min-h-13 cursor-pointer rounded-xl bg-primary-600 px-4 font-semibold text-white"
            onClick={() => dialog.current?.showModal()}
          >
            방문 가능 일정 문의
          </button>
          <dialog
            className="m-auto max-h-[90dvh] w-[min(544px,92vw)] rounded-2xl p-6 text-grayscale-900 backdrop:bg-black/40"
            ref={dialog}
          >
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">방문 일정 문의하기</h2>
                <button
                  className="min-h-11 cursor-pointer px-2 text-primary-600"
                  onClick={() => dialog.current?.close()}
                >
                  닫기
                </button>
              </div>
              {desktop && (
                <div className="flex items-center gap-4">
                  <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg">
                    <LivingCover room={publicRoom} />
                  </div>
                  <b>{room.title}</b>
                </div>
              )}
              <label className="flex flex-col gap-2">
                방문 희망일 (선택)
                <input
                  type="date"
                  min={today}
                  value={schedule}
                  onChange={(e) => {
                    status("");
                    setSchedule(e.target.value);
                  }}
                  className="min-h-12 rounded-lg border border-grayscale-300 px-3"
                />
              </label>
              <p className="rounded-xl bg-grayscale-50 p-4 whitespace-pre-wrap">
                {text}
                {ROUTES.roomDetail(room.id)}
              </p>
              <p>
                문의 내용을 복사해 카카오 채널 채팅에 붙여넣고 직접 보내주세요. 문의만으로 방문이나
                계약이 확정되지 않아요.
              </p>
              <button
                className="min-h-12 cursor-pointer rounded-xl border border-primary-600 font-semibold text-primary-600"
                onClick={() => void copyInquiry(text)}
              >
                문의 내용 복사
              </button>
              {copied && <p role="status">{copied}</p>}
              <KakaoInquiryLink />
            </div>
          </dialog>
        </>
      )}
      <KakaoInquiryLink />
    </div>
  );
}
