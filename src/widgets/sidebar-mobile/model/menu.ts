import { GUEST_MENU, HOST_MENU, ROUTES } from "@/shared/config";

interface MenuGroup {
  key: string;
  label: string;
  /** 하위 메뉴가 없는 단일 링크 */
  href?: string;
  items?: readonly { label: string; href: string }[];
}

export const MOBILE_MENU: readonly MenuGroup[] = [
  { key: "intro", label: "서비스 소개", href: ROUTES.intro.root },
  { key: "listing", ...HOST_MENU },
  { key: "finding", ...GUEST_MENU },
  {
    key: "mypage",
    label: "마이페이지",
    items: [
      { label: "마이페이지로 가기", href: ROUTES.myPage },
      { label: "계정 정보", href: ROUTES.accountInfo },
      { label: "알림 설정", href: ROUTES.notificationSettings },
    ],
  },
];
