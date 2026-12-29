import { z } from "zod";

import { apiRequest } from "@/shared/api";

export type ProfileAction =
  | { kind: "deleteGender" }
  | { kind: "confirmContact"; field: "phone" | "email"; value: string }
  | { kind: "linkRequest" };

export async function changeKakaoProfile(action: ProfileAction) {
  switch (action.kind) {
    case "deleteGender":
      await apiRequest({ method: "DELETE", path: "/me/private-profile/gender" });
      return "성별을 삭제했어요. 다시 동의하기 전까지 자동 입력되지 않아요.";
    case "confirmContact":
      await apiRequest({
        method: "POST",
        path: "/me/kakao-sync/contact-confirmations",
        body: { field: action.field, value: action.value },
      });
      return "홈투게더 연락처를 변경했어요.";
    case "linkRequest": {
      const link = await apiRequest({
        method: "POST",
        path: "/me/operating-customer-link-requests",
        schema: z.object({ id: z.uuid(), state: z.enum(["PENDING", "APPROVED"]) }),
      });
      return link.state === "PENDING"
        ? "연결 요청이 접수됐어요. 본인 확인 후 담당자가 안내해 드립니다."
        : "이전 이용 기록이 이미 연결되어 있어요.";
    }
  }
}
