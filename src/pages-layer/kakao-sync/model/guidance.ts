export interface SyncResult {
  reason:
    "pending" | "expired" | "cancelled" | "saved" | "unavailable" | "account" | "unlink" | "retry";
  missing: readonly string[];
  active: boolean;
  returnTo: string | null;
  mode: "guest" | "host";
}

const guidance: Record<string, string> = {
  "CONSENT:name": "이름 제공에 동의해 주세요.",
  "CONSENT:account_email": "카카오계정 이메일 제공에 동의해 주세요.",
  "CONSENT:phone_number": "카카오계정 전화번호 제공에 동의해 주세요.",
  "CONSENT:age_range": "연령대 제공에 동의해 주세요.",
  "CONSENT:birthday": "생일 제공에 동의해 주세요.",
  "CONSENT:birthyear": "출생 연도 제공에 동의해 주세요.",
  "TERMS:termsOfService": "홈투게더 이용약관에 동의해 주세요.",
  "TERMS:privacyCollection": "회원가입 개인정보 수집·이용에 동의해 주세요.",
  NAME_MISSING: "카카오계정에 등록한 이름을 확인해 주세요.",
  EMAIL_MISSING: "카카오계정에 이메일을 등록해 주세요.",
  EMAIL_UNVERIFIED: "카카오계정의 이메일 인증을 마쳐 주세요.",
  PHONE_MISSING: "카카오계정의 휴대폰 번호를 확인해 주세요.",
  AGE_RANGE_MISSING: "카카오계정의 연령대를 확인해 주세요.",
  BIRTH_YEAR_INVALID: "카카오계정에 등록한 출생 연도를 확인해 주세요.",
  BIRTHDAY_INVALID: "카카오계정의 생일과 양력·음력 구분을 확인해 주세요.",
  AGE_RANGE_MISMATCH: "연령대와 생년월일이 일치하지 않아요. 카카오계정에서 확인해 주세요.",
  NAME_REVIEW_REQUIRED: "기존 이름과 달라요. 고객센터에 본인 확인을 요청해 주세요.",
  BIRTH_REVIEW_REQUIRED: "기존 생년 정보와 달라요. 고객센터에 본인 확인을 요청해 주세요.",
  UNDER_19: "홈투게더는 만 19세 이상부터 가입할 수 있어요.",
};

export function missingGuidance(missing: readonly string[]) {
  const items = missing.filter((code) => {
    if (code === "KAKAO_SYNC_REQUIRED") return false;
    const scope = (
      {
        NAME_MISSING: "name",
        EMAIL_MISSING: "account_email",
        PHONE_MISSING: "phone_number",
        AGE_RANGE_MISSING: "age_range",
        BIRTH_YEAR_INVALID: "birthyear",
        BIRTHDAY_INVALID: "birthday",
      } as Record<string, string>
    )[code];
    return !scope || !missing.includes("CONSENT:" + scope);
  });
  return [
    ...new Set(
      items.map((code) =>
        Object.hasOwn(guidance, code)
          ? guidance[code]
          : "필수 정보와 동의 항목을 다시 확인해 주세요.",
      ),
    ),
  ];
}

export function resultCopy(reason: SyncResult["reason"], existing: boolean) {
  switch (reason) {
    case "cancelled":
      return existing
        ? ["동의를 취소했어요", "기존 회원정보와 거래 내역은 그대로 유지돼요."]
        : ["로그인을 취소했어요", "카카오로 다시 시작하면 가입 또는 로그인을 이어갈 수 있어요."];
    case "expired":
      return ["진행 시간이 지났어요", "이번 시도가 만료됐어요. 카카오로 다시 시작해 주세요."];
    case "account":
      return ["카카오계정을 확인해 주세요", "처음에 사용한 카카오계정으로 다시 시도해 주세요."];
    case "unlink":
      return ["이전 계정의 탈퇴를 처리 중이에요", "카카오 연결 해제가 끝난 뒤 다시 시도해 주세요."];
    case "retry":
      return ["연결을 마치지 못했어요", "기존 정보는 유지돼요. 카카오로 다시 시도해 주세요."];
    case "unavailable":
      return ["가입 상태를 확인할 수 없어요", "잠시 후 처리 결과를 다시 확인해 주세요."];
    case "saved":
      return ["정보 확인을 마쳤어요", "이미 처리된 요청이에요. 카카오로 다시 로그인해 주세요."];
    case "pending":
      return existing
        ? ["추가 동의가 필요해요", "기존 회원번호와 예약·계약 내역은 그대로 유지돼요."]
        : [
            "가입 정보를 확인해 주세요",
            "아직 가입이 완료되지 않았어요. 아래 내용을 확인한 뒤 카카오로 다시 진행해 주세요.",
          ];
  }
}
