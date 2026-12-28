import { useState } from "react";

import { formatKoreanPhone, formatKoreanPhoneInput } from "@/shared/lib/korean-phone";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";
import { TextField } from "@/shared/ui/text-field";

import { changedPhone, type Member, people } from "../model/preview";
import { Heading, Panel } from "./preview-frame";

interface ProfileProps {
  member: Member;
  phone: string;
  changed: boolean;
  gender: boolean;
  updatePhone: (phone: string) => void;
  withdraw: () => void;
  back: () => void;
  logout: () => void;
}

export function Profile({
  member,
  phone,
  changed,
  gender,
  updatePhone,
  withdraw,
  back,
  logout,
}: ProfileProps) {
  const person = people[member];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(phone);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const invalid = !draft.startsWith("010") || !formatKoreanPhone(draft);
  function save(value: string) {
    updatePhone(value);
    setEditing(false);
    setNotice("연락처를 변경했어요.");
  }
  return (
    <Panel>
      <Heading detail={`회원번호 ${person.id} · 카카오싱크 연결 완료`}>내 정보</Heading>
      <dl className="my-4 divide-y divide-grayscale-100 text-body-2">
        {[
          ["이름", person.name],
          ["이메일", person.email],
          ["생년월일", person.birthday],
          ["가입 연령", "만 19세 이상 확인"],
        ].map(([key, value]) => (
          <div key={key} className="flex flex-wrap justify-between gap-1 py-3">
            <dt className="text-grayscale-600">{key}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
        <div className="py-3">
          <dt className="text-grayscale-600">홈투게더 연락처</dt>
          <dd className="mt-1">
            {editing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!invalid) save(draft);
                }}
              >
                <TextField
                  aria-label="새 연락처"
                  label="테스트용 번호만 입력해 주세요"
                  autoComplete="off"
                  value={draft}
                  inputMode="tel"
                  onChange={(e) => setDraft(formatKoreanPhoneInput(e.target.value))}
                  error={
                    invalid ? "010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요." : undefined
                  }
                />
                <div className="mt-2 flex justify-end gap-2">
                  <BtnCta
                    variant="stroke"
                    size="xs"
                    type="button"
                    onClick={() => setEditing(false)}
                  >
                    취소
                  </BtnCta>
                  <BtnCta size="xs" type="submit" disabled={invalid}>
                    저장
                  </BtnCta>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between font-medium">
                {phone}
                <BtnCta
                  variant="stroke"
                  size="xs"
                  onClick={() => {
                    setDraft(phone);
                    setEditing(true);
                    setNotice("");
                  }}
                >
                  연락처 수정
                </BtnCta>
              </div>
            )}
            {changed && !editing && phone !== changedPhone && (
              <div className="mt-3 rounded-xl bg-primary-50 p-3 text-label-1">
                카카오 번호({changedPhone})와 달라요. 직접 변경하기 전까지 기존 연락처를 유지해요.
                <button
                  className="mt-2 block py-1 font-semibold text-primary-600"
                  onClick={() => save(changedPhone)}
                >
                  카카오 번호로 변경
                </button>
              </div>
            )}
          </dd>
        </div>
        <div className="py-3">
          <dt className="text-grayscale-600">성별 자동 입력 · 나만 보기</dt>
          <dd className="mt-2 flex items-center justify-between font-medium">
            {gender ? (
              <>
                <span>여성</span>
                <BtnCta variant="stroke" size="xs" onClick={() => setConfirm(true)}>
                  동의 철회
                </BtnCta>
              </>
            ) : (
              "미입력"
            )}
          </dd>
        </div>
      </dl>
      <div role="status" className="mb-3 text-label-1 text-primary-600">
        {notice}
      </div>
      <BtnCta onClick={back}>돌아가기</BtnCta>
      <button className="mt-2 min-h-10 text-label-1 text-grayscale-600" onClick={logout}>
        로그아웃 후 다시 로그인해 보기
      </button>
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="성별 수집 동의를 철회할까요?"
        closeButton="none"
        footer={
          <div className="flex gap-2">
            <BtnCta className="flex-1" variant="stroke" onClick={() => setConfirm(false)}>
              취소
            </BtnCta>
            <BtnCta
              className="flex-1"
              onClick={() => {
                withdraw();
                setConfirm(false);
                setNotice("동의를 철회하고 성별을 삭제했어요.");
              }}
            >
              철회하기
            </BtnCta>
          </div>
        }
      >
        <p>저장한 성별을 삭제해요. 다시 동의하기 전까지 로그인해도 자동으로 입력되지 않아요.</p>
      </Modal>
    </Panel>
  );
}
