import "server-only";

import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { z } from "zod";

import { backendFetch, readSessionTokens, refreshSessionTokens } from "@/shared/api/server";

import { attemptTarget } from "../model/return-target";
import { attemptSchema, type StartedAttempt, startedAttemptSchema } from "./attempt.schema";

const PATH = "/auth/kakao-sync/attempts";
const PROOF = "kakao_sync_attempt";
const ID = "ht_kakao_sync_id";
const proofSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const options = {
  httpOnly: true,
  sameSite: "lax",
  path: "/auth",
  secure: process.env.NODE_ENV === "production",
} as const;

interface AttemptRef {
  id: string;
  proof: string;
}
export async function readAttempt(): Promise<AttemptRef | null> {
  const jar = await cookies();
  const proof = proofSchema.safeParse(jar.get(PROOF)?.value);
  const id = z.uuid().safeParse(jar.get(ID)?.value);
  return proof.success && id.success ? { id: id.data, proof: proof.data } : null;
}

export function clearAttempt(response: NextResponse) {
  for (const key of [PROOF, ID]) response.cookies.set(key, "", { ...options, maxAge: 0 });
}

export function writeAttempt(response: NextResponse, attempt: StartedAttempt, proof: string) {
  const maxAge = Math.min(1800, Math.ceil((Date.parse(attempt.expiresAt) - Date.now()) / 1000));
  if (maxAge <= 0) throw new Error("가입 시간이 만료되었습니다.");
  response.cookies.set(PROOF, proof, { ...options, maxAge });
  response.cookies.set(ID, attempt.attemptId, { ...options, maxAge });
}

export function attemptCookie(proof: string) {
  return PROOF + "=" + proof;
}

export async function startAttempt(returnTo: string | null, reconsent: boolean) {
  const previous = await readAttempt();
  const session = await readSessionTokens();
  let accessToken = session.accessToken;
  const authPresent = Boolean(session.refreshToken || session.accessToken);
  if (reconsent && !authPresent) throw new Error("로그인이 필요합니다.");

  const destination = attemptTarget(returnTo, authPresent);
  const start = () =>
    backendFetch(PATH, {
      method: "POST",
      redirect: "manual",
      accessToken,
      headers: {
        "Content-Type": "application/json",
        ...(previous ? { cookie: attemptCookie(previous.proof) } : {}),
      },
      body: JSON.stringify({
        returnTo: destination,
        genderAction: reconsent ? "RECONSENT" : undefined,
      }),
    });

  let response = !accessToken && session.refreshToken ? null : await start();
  let renewed;
  if ((!response || response.status === 401) && session.refreshToken) {
    const result = await refreshSessionTokens(session.refreshToken);
    if (!result.tokens) throw new Error("로그인을 다시 진행해 주세요.");
    renewed = result.tokens;
    accessToken = renewed.accessToken;
    response = await start();
  }
  if (!response) throw new Error("인증 요청을 확인하지 못했습니다.");
  // 비활성 환경은 시도 API가 404를 반환한다. 초안 소유 확인 실패도 404이므로 구분한다.
  if (response.status === 404 && !reconsent) {
    if (accessToken) {
      const me = await backendFetch("/me", { accessToken, redirect: "manual" });
      const check = z.object({ user: z.object({ id: z.uuid() }), kakaoSync: z.never().optional() });
      if (!me.ok || !check.safeParse(await me.json()).success)
        throw new Error("회원 상태를 확인해 주세요.");
    }
    return { renewed };
  }
  if (!response.ok) throw new Error("가입 시도를 시작하지 못했습니다.");
  const attempt = startedAttemptSchema.parse(await response.json());
  const issued = response.headers.getSetCookie().find((line) => line.startsWith(PROOF + "="));
  // API가 기존 PENDING 시도를 재사용할 때에는 Set-Cookie를 다시 주지 않는다.
  const proof = proofSchema.parse(
    issued
      ? issued.split(";", 1)[0].slice(PROOF.length + 1)
      : previous?.id === attempt.attemptId
        ? previous.proof
        : undefined,
  );
  return { attempt, proof, renewed };
}

export async function lookupAttempt(ref: AttemptRef) {
  const response = await backendFetch(PATH + "/" + ref.id, {
    headers: { cookie: attemptCookie(ref.proof) },
    redirect: "manual",
  });
  if (response.status === 404) return { status: "EXPIRED" as const, missing: [] };
  if (!response.ok) throw new Error("가입 상태를 확인하지 못했습니다.");
  const data = attemptSchema.parse(await response.json());
  if (data.attemptId !== ref.id) throw new Error("현재 가입 시도와 다릅니다.");
  return data;
}

export async function cancelAttempt(ref: AttemptRef) {
  return backendFetch(PATH + "/" + ref.id, {
    method: "DELETE",
    headers: { cookie: attemptCookie(ref.proof) },
    redirect: "manual",
  });
}
