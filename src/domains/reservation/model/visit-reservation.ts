export const visitStatuses = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "rejected",
  "expired",
] as const;
export type VisitStatus = (typeof visitStatuses)[number];
export type ReservationTab = "all" | VisitStatus;
export type ReservationViewer = "student" | "host";

export const visitStatusLabels: Record<VisitStatus, string> = {
  pending: "승인 대기",
  confirmed: "예약 확정",
  completed: "방문 완료",
  cancelled: "취소",
  rejected: "거절",
  expired: "자동 만료",
};

export function isClosedVisit(status: VisitStatus): boolean {
  return status === "cancelled" || status === "rejected" || status === "expired";
}

export const visitContactTimeLabels = {
  morning: "오전",
  afternoon: "오후",
  lateAfternoon: "늦은 오후",
  evening: "저녁",
};

export interface VisitRoom {
  id: string;
  title: string;
  subtitle: string | null;
  region: string;
  thumbnailUrl: string | null;
  availableForRequest: boolean;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
}

export interface VisitCandidate {
  slot: number;
  startsAt: string;
  selectable: boolean;
  availability: "available" | "elapsed" | "blocked" | "closed";
}

export interface VisitAction {
  allowed: boolean;
  reasonCode: string | null;
  untilExclusive: string | null;
}

export type VisitActions = {
  accept: VisitAction;
  reject: VisitAction;
  cancel: VisitAction;
  cancelAndReapply: VisitAction;
  writeReview: VisitAction;
};

export interface VisitParticipant {
  name: string;
  introduction: string | null;
  contactTime?: "morning" | "afternoon" | "lateAfternoon" | "evening";
}

export interface VisitReservationCard {
  id: string;
  reservationNumber: string;
  version: number;
  status: VisitStatus;
  createdAt: string;
  responseDeadlineAt: string;
  candidates: VisitCandidate[];
  visit: { scheduledAt: string } | null;
  room: VisitRoom;
  participant: VisitParticipant;
  review: { visitId: string | null; submitted: boolean };
  termination: { reasonCode: string; message: string | null } | null;
  actions: VisitActions;
}

export interface VisitReservationDetail extends VisitReservationCard {
  address: {
    building: string | null;
    approximate: string | null;
    full: string | null;
    fullAccessUntilExclusive: string | null;
  };
  reapplicationRecommended: boolean;
}

export interface VisitReservationResult {
  serverNow: string;
  reservation: VisitReservationDetail;
}

export interface VisitReservationPage {
  serverNow: string;
  items: VisitReservationCard[];
  page: number;
  limit: number;
  total: number;
}

export interface VisitRequestContext {
  serverNow: string;
  room: VisitRoom;
  canRequestVisit: boolean;
  blockedReason: string | null;
  blockingReservationId: string | null;
  policy: {
    firstDate: string;
    lastDate: string;
    maxCandidates: number;
    allowedLocalTimes: string[];
    slotDurationMinutes: number;
  };
  blockedSlots: { startsAt: string; endsAt: string }[];
}

export interface VisitReview {
  visitId: string;
  hostRating: number;
  roomMatchRating: number;
  content: string;
  createdAt: string;
}

export function canUseVisitAction(action: VisitAction, serverTime: number): boolean {
  return (
    action.allowed &&
    (action.untilExclusive === null || serverTime < Date.parse(action.untilExclusive))
  );
}
