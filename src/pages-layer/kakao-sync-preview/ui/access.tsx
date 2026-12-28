import { useState } from "react";

import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";

import { historyRows, people } from "../model/preview";
import { Heading, Panel } from "./preview-frame";

export function AccessLinks({ authenticated = false }: { authenticated?: boolean }) {
  const [dialog, setDialog] = useState<"history" | "support" | null>(null);
  const history = authenticated && dialog === "history";
  return (
    <>
      {authenticated && (
        <BtnCta variant="stroke" className="mt-2 w-full" onClick={() => setDialog("history")}>
          기존 거래 내역 보기
        </BtnCta>
      )}
      <button
        type="button"
        className="mt-1 min-h-11 text-label-1 font-medium text-grayscale-600 underline underline-offset-4"
        onClick={() => setDialog("support")}
      >
        고객센터
      </button>
      <Modal
        open={dialog !== null}
        onClose={() => setDialog(null)}
        closeButton="none"
        title={history ? "기존 거래 내역" : "고객센터"}
        footer={
          <BtnCta className="w-full" onClick={() => setDialog(null)}>
            닫기
          </BtnCta>
        }
      >
        {history ? (
          <>
            <p className="text-body-2 text-grayscale-600">
              {people.existing.name}님의 거래 내역입니다. 필수 동의 전에는 조회만 할 수 있어요.
            </p>
            <ul className="divide-y divide-grayscale-100">
              {historyRows.map(([type, label, status]) => (
                <li key={type} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="mb-1 text-label-2 text-grayscale-600">{type}</p>
                    <p className="font-medium">{label}</p>
                  </div>
                  <span className="shrink-0 rounded-md bg-primary-50 px-2 py-1 text-caption-1 font-semibold text-primary-600">
                    {status}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="space-y-2 text-body-2 text-grayscale-700">
            <h3 className="font-semibold text-grayscale-900">기존 거래가 사라지나요?</h3>
            <p>
              사용하던 카카오계정으로 로그인하면 이전 예약과 계약 내역이 유지돼요. 필수 동의 전에는
              내역을 조회할 수 있지만 변경하거나 취소할 수 없어요.
            </p>
            <h3 className="pt-3 font-semibold text-grayscale-900">로그인이 어려우신가요?</h3>
            <p>홈투게더 고객센터로 문의해 주세요.</p>
            <p className="font-medium">contact@hometogether.kr</p>
          </div>
        )}
      </Modal>
    </>
  );
}

export function ExistingAccess({ deferred, proceed }: { deferred: boolean; proceed: () => void }) {
  return (
    <Panel photo>
      <p className="mb-3 text-label-1 font-semibold text-primary-600">
        기존 회원 · {people.existing.id}
      </p>
      <Heading detail="회원번호와 기존 예약·계약 내역은 그대로 유지돼요.">
        {deferred ? (
          "필수 동의를 미뤘어요"
        ) : (
          <>
            {people.existing.name}님, 계속 이용하려면
            <br />
            추가 동의가 필요해요
          </>
        )}
      </Heading>
      <div className="mt-5 rounded-xl bg-primary-50 p-4 text-label-1 text-grayscale-700">
        <p className="mb-1 font-semibold text-grayscale-900">연령대 · 생일 · 출생 연도</p>만 19세
        이상인지 확인하기 위해 카카오에서 받아요. 연령대는 확인 후 바로 삭제하고 나머지는 탈퇴
        시까지 보관해요.
      </div>
      <p className="my-5 text-label-1 text-grayscale-600">
        동의 전에는 기존 거래 내역 조회와 고객센터만 이용할 수 있어요.
      </p>
      <BtnCta size="l" onClick={proceed}>
        필수 동의 진행하기
      </BtnCta>
      <AccessLinks authenticated />
    </Panel>
  );
}
