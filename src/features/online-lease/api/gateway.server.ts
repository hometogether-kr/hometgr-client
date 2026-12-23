import "server-only";

import { setTimeout as wait } from "node:timers/promises";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  challengeSchema,
  confirmationSchema,
  documentSchema,
  generatedSchema,
  generationSchema,
  lastFourSchema,
  qrSchema,
  resultSchema,
  savedInputSchema,
  saveInputSchema,
  signingBodySchema,
  summarySchema,
} from "@/domains/online-lease";
import { getServerEnv } from "@/shared/config/env.server";

import {
  clearCookie,
  exchangeResultSchema,
  getLeaseState,
  privateHeaders,
  putCookie,
} from "./session.server";
import { requestLeaseApi, upstreamError } from "./upstream.server";

const empty = z.strictObject({});
const qrCooldownMs = 5_000;
const reads = {
  summary: ["", summarySchema],
  inputs: ["/inputs", savedInputSchema],
  document: ["/documents/current", documentSchema],
  result: ["/result", resultSchema],
} as const;
const writes = {
  inputs: ["PATCH", "/inputs", saveInputSchema, savedInputSchema],
  generate: ["POST", "/documents", generationSchema, generatedSchema],
} as const;
function reply(value: unknown, status = 200) {
  return NextResponse.json(value, { status, headers: privateHeaders });
}
function error(code: string, status: number) {
  return reply({ code }, status);
}
async function bodyOf(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !== "application/json" ||
    !request.body
  )
    return null;
  const reader = request.body.getReader(),
    max = 16384;
  let length = 0;
  const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > max) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}
async function receive(response: Response, schema: z.ZodType) {
  if (!response.ok) {
    const issue = await upstreamError(response);
    return error(issue.code, issue.status);
  }
  const parsed = schema.safeParse(await response.json().catch(() => null));
  return parsed.success ? reply(parsed.data, response.status) : error("LEASE_UNAVAILABLE", 502);
}
async function handle(request: NextRequest, flow: string, op: string) {
  if (!z.uuid().safeParse(flow).success || request.nextUrl.search) return error("NOT_FOUND", 404);
  const { invitation, session, attempt } = getLeaseState(request.cookies, flow);
  const writing = request.method !== "GET";
  if (writing) {
    const csrf = session?.csrf ?? invitation?.csrf;
    if (!csrf) return error("ACCESS_EXPIRED", 401);
    if (
      request.headers.get("origin") !== new URL(getServerEnv().APP_BASE_URL).origin ||
      request.headers.get("x-lease-csrf") !== csrf
    )
      return error("REQUEST_DENIED", 403);
  }
  const body = writing ? await bodyOf(request) : undefined;
  if (writing && body === null) return error("INPUT_INVALID", 422);
  if (op === "exchange" && request.method === "POST") {
    if (!invitation) return error("ACCESS_EXPIRED", 401);
    const input = z.strictObject({ last4: lastFourSchema }).safeParse(body);
    if (!input.success) return error("INPUT_INVALID", 422);
    const upstream = await requestLeaseApi(request, "POST", "/host-contract-access/sessions", {
      token: invitation.token,
      last4: input.data.last4,
    });
    if (!upstream.ok) {
      const issue = await upstreamError(upstream);
      return error(issue.code, issue.status);
    }
    const exchanged = exchangeResultSchema.safeParse(await upstream.json());
    if (!exchanged.success) return error("LEASE_UNAVAILABLE", 502);
    const expires = Math.min(Date.parse(exchanged.data.expiresAt), Date.now() + 30 * 60000);
    if (expires <= Date.now()) return error("ACCESS_EXPIRED", 401);
    const next = reply({ verified: true });
    putCookie(next, flow, "session", {
      contractId: exchanged.data.contractId,
      sessionToken: exchanged.data.sessionToken,
      last4: input.data.last4,
      purpose: invitation.purpose,
      csrf: invitation.csrf,
      expires,
    });
    clearCookie(next, flow, "attempt");
    return next;
  }
  if (!session) return error("ACCESS_EXPIRED", 401);
  if (session.purpose === "copy" && !["summary", "result", "pdf"].includes(op))
    return error("NOT_FOUND", 404);
  const path = "/host-contracts/" + session.contractId;
  const send = (method: string, suffix: string, payload?: unknown, key?: string) =>
    requestLeaseApi(request, method, path + suffix, payload, session.sessionToken, key);
  if (!writing && Object.hasOwn(reads, op)) {
    const [suffix, schema] = reads[op as keyof typeof reads];
    return receive(await send("GET", suffix), schema);
  }
  if (!writing && (op === "html" || op === "pdf")) {
    const upstream = await send("GET", op === "html" ? "/documents/current/html" : "/pdf");
    if (!upstream.ok) {
      const issue = await upstreamError(upstream);
      return error(issue.code, issue.status);
    }
    const type = op === "html" ? "text/html" : "application/pdf";
    if (upstream.headers.get("content-type")?.split(";")[0] !== type)
      return error("LEASE_UNAVAILABLE", 502);
    const headers = new Headers(privateHeaders);
    headers.set("Content-Type", op === "html" ? "text/html; charset=utf-8" : type);
    if (op === "html")
      headers.set(
        "Content-Security-Policy",
        "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'; sandbox",
      );
    else
      headers.set(
        "Content-Disposition",
        upstream.headers.get("content-disposition") ?? 'attachment; filename="lease.pdf"',
      );
    return new NextResponse(upstream.body, { status: 200, headers });
  }
  if (Object.hasOwn(writes, op)) {
    const [method, suffix, input, output] = writes[op as keyof typeof writes];
    if (request.method !== method) return error("NOT_FOUND", 404);
    const parsed = input.safeParse(body);
    if (!parsed.success) return error("INPUT_INVALID", 422);
    return receive(await send(method, suffix, parsed.data), output);
  }
  if (request.method !== "POST") return error("NOT_FOUND", 404);
  if (op === "prepare") {
    const prepared = z.strictObject({ key: z.uuid(), body: signingBodySchema }).safeParse(body);
    if (!prepared.success) return error("INPUT_INVALID", 422);
    // Commit the user's consent and request key to a short-lived cookie before contacting the signing API.
    const next = reply({ prepared: true });
    putCookie(next, flow, "attempt", { ...prepared.data, expires: session.expires });
    return next;
  }
  if (!["issue", "qr", "confirm"].includes(op)) return error("NOT_FOUND", 404);
  if (!empty.safeParse(body).success) return error("INPUT_INVALID", 422);
  if (!attempt) return error("CHALLENGE_EXPIRED", 410);
  if (op === "issue") {
    const issue = () => send("POST", "/signing-challenges", attempt.body, attempt.key);
    const restoringQr = !!attempt.challengeId && attempt.body.presentation === "desktop";
    let upstream = await issue();
    // Replaying an issued desktop challenge also requests a QR, which has its own cooldown.
    if (restoringQr && upstream.status === 429) {
      const failure = await upstreamError(upstream);
      if (failure.code !== "SIGNING_RATE_LIMITED") return error(failure.code, failure.status);
      await wait(qrCooldownMs, undefined, { signal: request.signal });
      upstream = await issue();
    }
    if (!upstream.ok) {
      const failure = await upstreamError(upstream);
      if (restoringQr && failure.code === "SIGNING_RATE_LIMITED")
        return error("QR_RATE_LIMITED", failure.status);
      return error(failure.code, failure.status);
    }
    const issued = challengeSchema.safeParse(await upstream.json());
    if (!issued.success || (attempt.challengeId && issued.data.challengeId !== attempt.challengeId))
      return error("LEASE_UNAVAILABLE", 502);
    const next = reply(issued.data);
    if (!attempt.challengeId)
      putCookie(next, flow, "attempt", { ...attempt, challengeId: issued.data.challengeId });
    return next;
  }
  if (!attempt.challengeId) return error("CHALLENGE_EXPIRED", 410);
  return receive(
    await send("POST", "/signing-challenges/" + attempt.challengeId + "/" + op, {}),
    op === "qr" ? qrSchema : confirmationSchema,
  );
}
export async function handleLeaseRequest(request: NextRequest, flow: string, op: string) {
  try {
    const next = await handle(request, flow, op);
    if (next.status === 401 && op !== "exchange") clearCookie(next, flow, "session");
    return next;
  } catch {
    return error("LEASE_UNAVAILABLE", 503);
  }
}
