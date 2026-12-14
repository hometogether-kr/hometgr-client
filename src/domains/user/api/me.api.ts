import { ApiError, apiRequest, toApiError } from "@/shared/api";

import type { Session } from "../model/current-user";
import { meResponseDtoSchema, type SessionIdentity, sessionIdentitySchema } from "./user.dto";
import { toSession } from "./user.mapper";

export async function fetchSessionIdentity(signal?: AbortSignal): Promise<SessionIdentity | null> {
  const response = await fetch("/api/auth/session-identity", { method: "POST", signal });
  if (response.status === 401) return null;
  if (!response.ok) throw toApiError(response.status, null);

  const parsed = sessionIdentitySchema.safeParse(await response.json());
  if (!parsed.success) {
    throw new ApiError("로그인한 계정 정보를 확인하지 못했습니다.", {
      status: response.status,
      kind: "contract",
      cause: parsed.error,
    });
  }
  return parsed.data;
}

export async function fetchUserProfile(signal?: AbortSignal): Promise<Session> {
  const dto = await apiRequest({ path: "/me", schema: meResponseDtoSchema, signal });
  return toSession(dto);
}

export async function logout(): Promise<void> {
  const response = await fetch("/api/auth/logout", { method: "POST" });
  if (!response.ok && response.status !== 401) throw toApiError(response.status, null);
}
