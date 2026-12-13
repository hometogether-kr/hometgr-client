import "server-only";

import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { lastFourSchema, signingBodySchema } from "@/domains/online-lease";
import { getServerEnv } from "@/shared/config/env.server";

export const tokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);
const purpose = z.enum(["access", "copy"]);
const ephemeral = { expires: z.number().int().positive() };
const invitationSchema = z.object({ ...ephemeral, token: tokenSchema, purpose, csrf: z.uuid() });
export const exchangeResultSchema = z.object({
  contractId: z.uuid(),
  sessionToken: tokenSchema,
  expiresAt: z.iso.datetime({ offset: true }),
});
const sessionSchema = z.object({
  ...ephemeral,
  contractId: z.uuid(),
  sessionToken: tokenSchema,
  last4: lastFourSchema,
  purpose,
  csrf: z.uuid(),
});
const attemptSchema = z.object({
  ...ephemeral,
  key: z.uuid(),
  body: signingBodySchema,
  challengeId: z.uuid().optional(),
});
interface CookieReader {
  get(name: string): { value: string } | undefined;
}
const schemas = { invitation: invitationSchema, session: sessionSchema, attempt: attemptSchema };
type Kind = keyof typeof schemas;
const age = 30 * 60 * 1000;
export const privateHeaders = {
  "Cache-Control": "private, no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

export function bffKey() {
  const value = process.env.HOST_CONTRACT_BFF_KEY;
  if (!value || !/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error("LEASE_CONFIG");
  const key = Buffer.from(value, "base64");
  if (key.length !== 32 || key.toString("base64") !== value) throw new Error("LEASE_CONFIG");
  return key;
}
function cookieKey() {
  return createHmac("sha256", bffKey()).update("hometogether/host-lease/cookie/v1").digest();
}
function flowPath(flow: string) {
  return "/host-contracts/open/" + flow;
}
function cookieName(flow: string, kind: Kind) {
  return "ht-lease-" + flow + "-" + kind;
}
function seal(name: string, data: unknown) {
  const iv = randomBytes(12),
    cipher = createCipheriv("aes-256-gcm", cookieKey(), iv);
  cipher.setAAD(Buffer.from(name));
  const content = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), content]).toString("base64url");
}
function read<K extends Kind>(
  reader: CookieReader,
  flow: string,
  kind: K,
): z.infer<(typeof schemas)[K]> | null {
  const name = cookieName(flow, kind),
    value = reader.get(name)?.value;
  if (!value || value.length > 3000 || !z.uuid().safeParse(flow).success) return null;
  try {
    const bytes = Buffer.from(value, "base64url"),
      decipher = createDecipheriv("aes-256-gcm", cookieKey(), bytes.subarray(0, 12));
    decipher.setAAD(Buffer.from(name));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const parsed = schemas[kind].parse(
      JSON.parse(
        Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("utf8"),
      ),
    );
    return parsed.expires > Date.now() ? (parsed as z.infer<(typeof schemas)[K]>) : null;
  } catch {
    return null;
  }
}
export function getLeaseState(reader: CookieReader, flow: string) {
  return {
    invitation: read(reader, flow, "invitation"),
    session: read(reader, flow, "session"),
    attempt: read(reader, flow, "attempt"),
  };
}
export function putCookie<K extends Kind>(
  response: NextResponse,
  flow: string,
  kind: K,
  data: z.infer<(typeof schemas)[K]>,
) {
  const name = cookieName(flow, kind);
  const app = new URL(getServerEnv().APP_BASE_URL);
  const secure = app.protocol === "https:";
  if (
    !secure &&
    (process.env.VERCEL ||
      app.protocol !== "http:" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(app.hostname))
  )
    throw new Error("LEASE_CONFIG");
  response.cookies.set(name, seal(name, data), {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: flowPath(flow),
    expires: new Date(data.expires),
  });
}
export function clearCookie(response: NextResponse, flow: string, kind: Kind) {
  response.cookies.delete({ name: cookieName(flow, kind), path: flowPath(flow) });
}

export function receiveInvitation(request: NextRequest, linkPurpose: "access" | "copy") {
  const flow = randomUUID();
  try {
    const destination = new URL(flowPath(flow), getServerEnv().APP_BASE_URL);
    const response = NextResponse.redirect(destination, { status: 303, headers: privateHeaders });
    const values = request.nextUrl.searchParams.getAll("token");
    if (values.length === 1 && tokenSchema.safeParse(values[0]).success)
      putCookie(response, flow, "invitation", {
        token: values[0],
        purpose: linkPurpose,
        csrf: randomUUID(),
        expires: Date.now() + age,
      });
    return response;
  } catch {
    return new NextResponse("계약 링크를 열 수 없어요. 잠시 후 다시 시도해 주세요.", {
      status: 503,
      headers: privateHeaders,
    });
  }
}
export async function leasePageAccess(flow: string) {
  const { session, invitation, attempt } = getLeaseState(await cookies(), flow);
  return {
    flow,
    csrf: session?.csrf ?? invitation?.csrf ?? "",
    authenticated: !!session,
    last4: session?.last4 ?? "",
    purpose: session?.purpose ?? invitation?.purpose ?? "access",
    attempt:
      session && attempt
        ? {
            documentHash: attempt.body.documentHash,
            documentVersion: attempt.body.documentVersion,
            consentVersion: attempt.body.consentVersion,
            issued: !!attempt.challengeId,
          }
        : null,
  };
}
