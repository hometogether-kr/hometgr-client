import { useState } from "react";

import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";

import { type Member, people, room } from "../model/preview";
import { Heading, Panel } from "./preview-frame";

interface DestinationProps {
  member: Member;
  completed: boolean;
  host: boolean;
  changed: boolean;
  showProfile: () => void;
}

export function Destination({ member, completed, host, changed, showProfile }: DestinationProps) {
  const [showNext, setShowNext] = useState(false);
  return (
    <Panel photo host={host}>
      {completed && (
        <div
          role="status"
          className="mb-6 flex items-center gap-2 rounded-xl bg-primary-50 p-4 text-body-2 font-semibold text-primary-600"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <circle cx="10" cy="10" r="10" fill="currentColor" />
            <path
              d="m5.5 10 3 3 6-6"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {member === "new" ? "가입이 완료됐어요" : "기존 계정에 연결됐어요"}
        </div>
      )}
      <p className="mb-2 text-label-1 font-semibold text-primary-600">
        {host ? "집주인 · 임시 저장" : "게스트 · 방문예약 가능"}
      </p>
      <Heading
        detail={
          host
            ? "저장해 둔 내용부터 방 등록을 이어갈 수 있어요."
            : "방문 가능 일정을 확인하고 원하는 시간을 직접 선택해 주세요. 아직 예약이 신청되지 않았어요."
        }
      >
        {host ? "방 등록 이어하기" : room.title}
      </Heading>
      <div className="my-6 border-y border-grayscale-100 py-4 text-body-2">
        <p className="font-medium">
          {people[member].name}님 · {people[member].id}
        </p>
        <p className="mt-1 text-grayscale-600">
          {changed
            ? "카카오 번호와 기존 연락처가 달라요. 내 정보에서 사용할 번호를 확인해 주세요."
            : member === "existing"
              ? "이전 예약과 계약 내역이 그대로 유지돼요."
              : "내 정보에서 연락처와 프로필을 확인할 수 있어요."}
        </p>
      </div>
      <BtnCta size="l" onClick={() => setShowNext(true)}>
        {host ? "저장한 초안 보기" : "방문 일정 보기"}
      </BtnCta>
      <BtnCta variant="stroke" className="mt-2" onClick={showProfile}>
        내 정보 보기
      </BtnCta>
      <Modal
        open={showNext}
        onClose={() => setShowNext(false)}
        closeButton="none"
        title={host ? "작성 중인 매물" : "방문 가능 일정"}
        footer={
          <BtnCta className="w-full" onClick={() => setShowNext(false)}>
            닫기
          </BtnCta>
        }
      >
        <p className="font-semibold">{host ? "망원동 거실이 넓은 집" : room.title}</p>
        <p>
          {host
            ? "서울 마포구 망원동 · 개인실 2개 · 공용 거실"
            : "평일 오후 2시 ~ 6시 · 주말 오전 10시 ~ 오후 4시"}
        </p>
        <p className="text-label-1 text-grayscale-600">
          미리보기에서는 실제 예약이나 매물 등록을 할 수 없어요.
        </p>
      </Modal>
    </Panel>
  );
}
