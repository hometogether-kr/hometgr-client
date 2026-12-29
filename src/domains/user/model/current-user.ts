import type { UserConsents } from "./consent";
import type { MemberRole } from "./member-role";

/**
 * 서버 사용자 권한 (OpenAPI: UserRole)
 *
 * 화면에서 다루는 `MemberRole`(host·guest)보다 넓습니다. 관리자 권한이 여기에 포함됩니다.
 */
export type UserRole =
  | "student"
  | "host"
  | "admin"
  | "superAdmin"
  | "roomManager"
  | "reservationManager"
  | "paymentManager"
  | "csManager";

/** 로그인한 사용자 — 온보딩 전에는 이름·연락처가 비어 있을 수 있습니다. */
export interface CurrentUser {
  id: string;
  role: UserRole;
  /** 화면에서 쓰는 회원 유형. 관리자 계정이면 null */
  memberRole: MemberRole | null;
  name: string | null;
  email: string | null;
  phone: string | null;
  introduction: string | null;
  isOnboarded: boolean;
}

/** /me에서 읽은 상세 회원 정보와 동의 상태 */
export interface Session {
  kakaoSync?: {
    required: boolean;
    policyVersion: string;
    connectedAt: string | null;
    missing: string[];
    nextAction: "START_KAKAO_SYNC" | null;
  };
  onboardingRequired: boolean;
  user: CurrentUser;
  consents: UserConsents | null;
}
