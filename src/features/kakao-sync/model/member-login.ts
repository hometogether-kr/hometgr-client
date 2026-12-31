import { z } from "zod";

import { visitStatuses } from "@/domains/reservation";
import type { AccountMode } from "@/domains/user";
import { ROUTES } from "@/shared/config";
import { parseAuthReturnPath } from "@/shared/lib/auth-return";

export function isKakaoTalk(userAgent: string | null) {
  return /\bKAKAOTALK\b/i.test(userAgent ?? "");
}

export interface MemberLoginTarget {
  returnTo: string;
  mode?: AccountMode;
}

const uuid = z.uuid();
const reservationStatus = z.enum([...visitStatuses, "visited"]);

function reservationList(path: string, query: URLSearchParams): MemberLoginTarget {
  const host = path === ROUTES.hostReservations;
  const id = uuid.safeParse(query.get("id"));
  if (host && id.success) return { mode: "host", returnTo: ROUTES.hostReservationDetail(id.data) };

  const params = new URLSearchParams();
  const status = reservationStatus.safeParse(
    query.get("status") ?? (host ? query.get("tab") : null),
  ).data;
  const page = query.get("page");
  if (status) params.set("status", status === "visited" ? "completed" : status);
  if (page && /^[1-9]\d{0,8}$/.test(page)) params.set("page", page);
  return {
    mode: host ? "host" : "guest",
    returnTo: path + (params.size ? "?" + params.toString() : ""),
  };
}

function settlement(path: string, query: URLSearchParams): MemberLoginTarget {
  const role = path === ROUTES.settlements.host ? "host" : "student";
  const contract = uuid.safeParse(query.get("contractId"));
  const record = uuid.safeParse(query.get(role === "host" ? "payoutId" : "roundId"));
  return {
    mode: role === "host" ? "host" : "guest",
    returnTo: contract.success
      ? ROUTES.settlements.forContract(role, contract.data, record.data)
      : path,
  };
}

// 매물 공개 화면, 별도 초대 인증, 관리자와 가입 경로는 포함하지 않는다.
// 브라우저와 BFF 모두 같은 규칙으로 화면 주소만 복원한다. 변경·제출 동작은 재생하지 않는다.
export function memberLoginTarget(value: unknown): MemberLoginTarget | null {
  const safe = parseAuthReturnPath(value);
  if (!safe) return null;
  const [path] = safe.split(/[?#]/, 1);
  const query = new URL(safe, "https://app.invalid").searchParams;
  switch (path) {
    case ROUTES.myPage:
      return { returnTo: path };
    case ROUTES.settlementAccount:
    case ROUTES.listing.start:
    case ROUTES.listing.checklist:
    case ROUTES.listing.complete:
    case ROUTES.contracts.hostList:
      return { mode: "host", returnTo: path };
    case ROUTES.contracts.studentList:
      return { mode: "guest", returnTo: path };
    case ROUTES.reservations:
    case ROUTES.hostReservations:
      return reservationList(path, query);
    case ROUTES.settlements.student:
    case ROUTES.settlements.host:
      return settlement(path, query);
    case ROUTES.listing.manage: {
      const filter = query.get("filter");
      const params =
        filter && /^[가-힣 ]{1,12}$/.test(filter)
          ? "?" + new URLSearchParams({ filter }).toString()
          : "";
      return { mode: "host", returnTo: path + params };
    }
  }

  const step = /^\/listing\/new\/steps\/([1-9]|10)$/.exec(path);
  if (step) {
    const draft = uuid.safeParse(query.get("draftId"));
    return {
      mode: "host",
      returnTo: draft.success
        ? ROUTES.listing.step(Number(step[1]), draft.data)
        : ROUTES.listing.start,
    };
  }
  const edit = /^\/listing\/manage\/([^/]+)$/.exec(path);
  if (edit && uuid.safeParse(edit[1]).success) {
    const menu = query.get("menu");
    return {
      mode: "host",
      returnTo: path + (menu && /^[a-zA-Z]{1,24}$/.test(menu) ? "?menu=" + menu : ""),
    };
  }

  const application = /^\/rooms\/([^/]+)\/(reservations|contracts)\/new$/.exec(path);
  if (application && uuid.safeParse(application[1]).success)
    return { mode: "guest", returnTo: path };

  const detail = /^\/(host\/)?(reservations|contracts)\/([^/]+)(\/review)?$/.exec(path);
  if (!detail || !uuid.safeParse(detail[3]).success) return null;
  const mode = detail[1] ? "host" : "guest";
  if (detail[4] && (mode === "host" || detail[2] !== "reservations")) return null;
  const document = detail[2] === "contracts" && query.get("view") === "document";
  return { mode, returnTo: path + (document ? "?view=document" : "") };
}
