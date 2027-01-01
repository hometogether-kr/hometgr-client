export type Member = "new" | "existing";

export interface Scenario {
  id: string;
  label: string;
  member: Member;
  entry: "login" | "gate" | "issue" | "cancelled";
}

export const scenarios: Scenario[] = [
  { id: "new", label: "방문예약 전 가입", member: "new", entry: "login" },
  { id: "host", label: "집주인 방 등록", member: "new", entry: "login" },
  { id: "email", label: "이메일 미인증", member: "new", entry: "issue" },
  { id: "phone", label: "전화번호 누락", member: "new", entry: "issue" },
  { id: "age", label: "만 19세 미만", member: "new", entry: "issue" },
  { id: "timeout", label: "가입 시간 만료", member: "new", entry: "issue" },
  { id: "retry", label: "일시적인 오류", member: "new", entry: "issue" },
  { id: "existing", label: "첫 접속 · 로그인 중", member: "existing", entry: "gate" },
  { id: "signed-out", label: "첫 접속 · 로그인 전", member: "existing", entry: "login" },
  { id: "login-cancelled", label: "로그인 취소", member: "existing", entry: "cancelled" },
  { id: "linked", label: "연결 후 재로그인", member: "existing", entry: "login" },
  { id: "changed", label: "연락처 불일치", member: "existing", entry: "login" },
  { id: "expired", label: "추가 동의 시간 만료", member: "existing", entry: "issue" },
];

export type Step = Scenario["entry"] | "consent" | "complete" | "profile" | "return";

export const people = {
  new: {
    name: "한소연",
    id: "HT-0328",
    phone: "010-0000-0328",
    email: "soyeon@example.com",
    birthday: "1999년 3월 28일",
  },
  existing: {
    name: "김지윤",
    id: "HT-0142",
    phone: "010-0000-0142",
    email: "jiyun@example.com",
    birthday: "1997년 9월 15일",
  },
};

export const changedPhone = "010-0000-0915";

export const room = {
  title: "햇살이 드는 조용한 개인실",
  address: "서울 마포구 연남동",
  image: "/images/listing-management/preview-bedroom.png",
};

export const historyRows = [
  ["방문예약", "연남동 개인실", "방문 완료"],
  ["전대차계약", "망원동 개인실", "계약 종료"],
  ["결제", "망원동 11월 전대료", "결제 완료"],
];

interface Issue {
  title: string;
  message: string;
  button: string;
}

export const issues: Record<string, Issue> = {
  email: {
    title: "이메일 인증이 필요해요",
    message:
      "카카오계정에서 이메일을 인증한 뒤 다시 확인해 주세요. 다른 정보는 다시 입력할 필요가 없어요.",
    button: "이메일 인증 후 다시 확인",
  },
  phone: {
    title: "전화번호를 확인해 주세요",
    message:
      "카카오에서 전화번호를 받지 못했어요. 카카오계정에 등록된 휴대폰 번호를 확인해 주세요.",
    button: "전화번호 등록 후 다시 확인",
  },
  age: {
    title: "만 19세부터 가입할 수 있어요",
    message:
      "현재 가입 연령에 해당하지 않아요. 생년월일이 잘못 등록되었다면 카카오계정에서 확인해 주세요.",
    button: "로그인 화면으로 돌아가기",
  },
  timeout: {
    title: "가입 시간이 지났어요",
    message: "30분이 지나 이번 가입에 사용한 임시 정보가 삭제됐어요. 카카오로 다시 시작해 주세요.",
    button: "다시 시작하기",
  },
  expired: {
    title: "동의 시간이 지났어요",
    message:
      "이번 동의 절차만 만료됐어요. 기존 거래 내역은 그대로이며, 필수 동의를 마치면 모든 서비스를 이용할 수 있어요.",
    button: "필수 동의 다시 진행하기",
  },
  retry: {
    title: "가입 상태를 확인하지 못했어요",
    message: "잠시 후 다시 확인해 주세요. 이미 가입됐다면 기존 계정으로 이어서 이용할 수 있어요.",
    button: "가입 상태 다시 확인",
  },
};
