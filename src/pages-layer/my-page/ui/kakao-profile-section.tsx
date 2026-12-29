import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  type CurrentUser,
  getKakaoContacts,
  getPrivateGender,
  userQueryKeys,
} from "@/domains/user";
import { changeKakaoProfile, type ProfileAction } from "@/features/kakao-sync";
import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";
import { useToast } from "@/shared/ui/toast";

import { AccountSection } from "./account-section";

type Action = ProfileAction | { kind: "reconsent" };
const titles = {
  confirmContact: "홈투게더 연락처를 변경할까요?",
  deleteGender: "성별 수집 동의를 철회할까요?",
  reconsent: "성별을 자동으로 입력할까요?",
  linkRequest: "이전 상담·입주 기록을 연결할까요?",
};

function confirmation(action: Action) {
  switch (action.kind) {
    case "reconsent":
      return "카카오에서 성별을 받아 본인만 보는 프로필에 입력해요. 선택 사항이며 언제든지 삭제할 수 있어요.";
    case "confirmContact":
      return (
        "앞으로 홈투게더 안내를 받을 " +
        (action.field === "email" ? "이메일을 " : "전화번호를 ") +
        action.value +
        "로 변경합니다."
      );
    case "deleteGender":
      return "저장된 성별을 삭제합니다. 다시 동의하기 전까지 로그인해도 자동 입력되지 않아요.";
    case "linkRequest":
      return "이전에 홈투게더에서 상담하거나 입주한 적이 있다면 확인을 요청할 수 있어요. 담당자가 본인 확인과 연결 동의를 거친 뒤 처리합니다.";
  }
}

export function KakaoProfileSection({ user }: { user: CurrentUser }) {
  const client = useQueryClient();
  const [action, setAction] = useState<Action | null>(null);
  const { showToast } = useToast();
  const key = userQueryKeys.me(user);
  const gender = useQuery({
    queryKey: [...key, "private-gender"],
    queryFn: ({ signal }) => getPrivateGender(signal),
    gcTime: 0,
  });
  const contacts = useQuery({
    queryKey: [...key, "kakao-contacts"],
    queryFn: ({ signal }) => getKakaoContacts(signal),
    gcTime: 0,
  });
  const change = useMutation({
    mutationFn: changeKakaoProfile,
    onSuccess: async (message, command) => {
      if (command.kind === "deleteGender")
        client.setQueryData([...key, "private-gender"], { gender: null });
      if (command.kind !== "linkRequest") await client.invalidateQueries({ queryKey: key });
      setAction(null);
      showToast(message, { variant: "success" });
    },
    onError: () => {
      setAction(null);
      void contacts.refetch();
      showToast("처리 결과를 확인하지 못했어요. 정보를 다시 확인해 주세요.", { variant: "error" });
    },
  });

  return (
    <AccountSection title="카카오싱크 연결 정보">
      <div className="divide-y divide-grayscale-100 text-body-2 break-keep">
        {contacts.isError && (
          <button
            type="button"
            className="py-3 text-primary-600"
            onClick={() => void contacts.refetch()}
          >
            연락처 다시 확인하기
          </button>
        )}
        {(["email", "phone"] as const).map((field) => {
          const value = contacts.data?.[field];
          if (!value) return null;
          return (
            <div key={field} className="space-y-3 py-4">
              <h3 className="font-semibold">
                카카오 {field === "email" ? "이메일" : "전화번호"}가 달라요
              </h3>
              <p className="break-all">{value}</p>
              <p className="text-grayscale-600">직접 변경하기 전까지 기존 연락처를 유지해요.</p>
              <BtnCta
                size="s"
                variant="stroke"
                onClick={() => setAction({ kind: "confirmContact", field, value })}
              >
                이 {field === "email" ? "이메일" : "번호"}로 변경
              </BtnCta>
            </div>
          );
        })}
        <div className="space-y-3 py-4">
          <h3 className="font-semibold">
            성별{" "}
            <span className="text-label-1 font-normal text-grayscale-600">선택 · 나만 보기</span>
          </h3>
          {gender.isError ? (
            <button
              type="button"
              className="text-primary-600"
              onClick={() => void gender.refetch()}
            >
              성별 다시 확인하기
            </button>
          ) : !gender.data ? (
            <p role="status">확인 중…</p>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>
                {gender.data.gender === "female"
                  ? "여성"
                  : gender.data.gender === "male"
                    ? "남성"
                    : "미입력"}
              </span>
              {gender.data.gender ? (
                <BtnCta
                  size="s"
                  variant="stroke"
                  onClick={() => setAction({ kind: "deleteGender" })}
                >
                  동의 철회 및 삭제
                </BtnCta>
              ) : (
                <BtnCta size="s" variant="stroke" onClick={() => setAction({ kind: "reconsent" })}>
                  카카오로 자동 입력
                </BtnCta>
              )}
            </div>
          )}
        </div>
        <div className="space-y-3 pt-4">
          <h3 className="font-semibold">이전 상담·입주 기록</h3>
          <p className="text-grayscale-600">
            오프라인으로 이용했던 홈투게더 기록을 현재 계정에 연결할 수 있어요.
          </p>
          <BtnCta variant="stroke" size="s" onClick={() => setAction({ kind: "linkRequest" })}>
            기록 연결 요청
          </BtnCta>
        </div>
      </div>
      {action && (
        <Modal
          open
          title={titles[action.kind]}
          closeButton="none"
          onClose={() => {
            if (!change.isPending) setAction(null);
          }}
          footer={
            <div className="flex flex-wrap gap-2">
              <BtnCta
                className="flex-1"
                variant="stroke"
                disabled={change.isPending}
                onClick={() => setAction(null)}
              >
                취소
              </BtnCta>
              {action.kind === "reconsent" ? (
                <form
                  className="flex-auto"
                  method="post"
                  action={ROUTES.auth.kakaoStart + "?mode=" + user.memberRole}
                >
                  <input type="hidden" name="genderAction" value="RECONSENT" />
                  <BtnCta type="submit" className="w-full">
                    동의하고 카카오로 이동
                  </BtnCta>
                </form>
              ) : (
                <BtnCta
                  className="flex-1"
                  loading={change.isPending}
                  onClick={() => change.mutate(action)}
                >
                  {action.kind === "deleteGender"
                    ? "철회하기"
                    : action.kind === "linkRequest"
                      ? "요청하기"
                      : "변경하기"}
                </BtnCta>
              )}
            </div>
          }
        >
          <p className="break-words">{confirmation(action)}</p>
          {action.kind === "reconsent" && (
            <a
              href={ROUTES.privacyPolicy + "?tab=gender"}
              target="_blank"
              rel="noopener noreferrer"
              className="text-label-1 text-primary-600 underline"
            >
              성별 수집·이용 동의문 보기
            </a>
          )}
        </Modal>
      )}
    </AccountSection>
  );
}
