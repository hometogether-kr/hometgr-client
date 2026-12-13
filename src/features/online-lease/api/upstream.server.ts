import "server-only";

import { createHash, createHmac, randomUUID } from "node:crypto";
import { z } from "zod";

import { authenticateCloudflareIp, normalizeClientIp } from "@/shared/api/cloudflare-ingress";
import { backendFetch } from "@/shared/api/server";
import { getServerEnv } from "@/shared/config/env.server";

import { bffKey } from "./session.server";

function loopback(url: URL) {
  return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
}
function clientIp(request: Request) {
  const env = getServerEnv(),
    app = new URL(env.APP_BASE_URL),
    api = new URL(env.API_BASE_URL);
  if (!process.env.VERCEL && loopback(app) && loopback(api)) return "127.0.0.1";
  if (app.protocol !== "https:" || api.protocol !== "https:") throw new Error("LEASE_CONFIG");
  if (process.env.HOST_CONTRACT_CF_INGRESS_SECRET) {
    return authenticateCloudflareIp(request.headers, {
      secret: process.env.HOST_CONTRACT_CF_INGRESS_SECRET,
      keyHeader: "x-host-contract-ingress-key",
      ipHeader: "x-host-contract-visitor-ip",
    }).slice(3);
  }
  if (process.env.VERCEL !== "1") throw new Error("LEASE_INGRESS");
  return normalizeClientIp(request.headers.get("x-vercel-forwarded-for")).slice(3);
}
export function requestLeaseApi(
  request: Request,
  method: string,
  path: string,
  body?: unknown,
  session?: string,
  key?: string,
) {
  const encoded = Buffer.from(
    JSON.stringify({
      ip: clientIp(request),
      ua: (request.headers.get("user-agent") ?? "").slice(0, 512),
      issuedAt: Math.floor(Date.now() / 1000),
      nonce: randomUUID(),
    }),
  ).toString("base64url");
  const json = JSON.stringify(body ?? null);
  const hash = createHash("sha256").update(json).digest("hex");
  const signature = createHmac("sha256", bffKey())
    .update([method, path, hash, encoded].join("\n"))
    .digest("base64url");
  return backendFetch(path, {
    method,
    headers: {
      "x-host-contract-context": encoded,
      "x-host-contract-signature": signature,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...(session ? { Authorization: "HostContract " + session } : {}),
      ...(key ? { "Idempotency-Key": key } : {}),
    },
    body: body === undefined ? undefined : json,
    redirect: "error",
    signal: AbortSignal.timeout(20000),
  });
}
const errorSchema = z.object({ code: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/) });
export async function upstreamError(response: Response) {
  const parsed = errorSchema.safeParse(await response.json().catch(() => null));
  return {
    status: response.status >= 400 ? response.status : 502,
    code: parsed.success ? parsed.data.code : "LEASE_UNAVAILABLE",
  };
}
