import { ROUTES } from "./routes";

/** PC 상단 메뉴와 모바일 사이드 메뉴에서 같은 이름과 순서를 사용합니다. */
export const HOST_MENU = {
  label: "내 방 운영",
  items: [
    { label: "매물 등록", href: ROUTES.listing.start },
    { label: "내 방 관리", href: ROUTES.listing.manage },
    { label: "예약 관리", href: ROUTES.hostReservations },
    { label: "계약 관리", href: ROUTES.contracts.hostList },
    { label: "정산 관리", href: ROUTES.settlements.host },
  ],
} as const;

export const GUEST_MENU = {
  label: "방 찾기",
  items: [
    { label: "매물 보기", href: ROUTES.roomMap },
    { label: "예약 관리", href: ROUTES.reservations },
    { label: "관심 목록", href: ROUTES.favorites },
    { label: "계약 관리", href: ROUTES.contracts.studentList },
    { label: "정산 관리", href: ROUTES.settlements.student },
  ],
} as const;
