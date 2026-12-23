import { z } from "zod";

import {
  challengeSchema,
  confirmationSchema,
  documentSchema,
  generatedSchema,
  type LeaseInput,
  qrSchema,
  resultSchema,
  savedInputSchema,
  type SigningBody,
  summarySchema,
} from "@/domains/online-lease";

export class LeaseError extends Error {
  constructor(
    readonly code: string,
    readonly status: number,
  ) {
    super(code);
  }
}
export function leaseClient(flow: string, csrf: string) {
  const root = "/host-contracts/open/" + encodeURIComponent(flow) + "/api/";
  async function request(op: string, method = "GET", body?: unknown) {
    const response = await fetch(root + op, {
      method,
      cache: "no-store",
      credentials: "same-origin",
      referrerPolicy: "no-referrer",
      headers:
        body === undefined
          ? undefined
          : { "content-type": "application/json", "x-lease-csrf": csrf },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const err = z.object({ code: z.string() }).safeParse(await response.json().catch(() => null));
      throw new LeaseError(err.success ? err.data.code : "LEASE_UNAVAILABLE", response.status);
    }
    return response;
  }
  async function json<T>(op: string, schema: z.ZodType<T>, method = "GET", body?: unknown) {
    const response = await request(op, method, body);
    return schema.parse(await response.json());
  }
  return {
    exchange: (last4: string) =>
      json("exchange", z.object({ verified: z.literal(true) }), "POST", { last4 }),
    summary: () => json("summary", summarySchema),
    inputs: () => json("inputs", savedInputSchema),
    save: (expectedInputVersion: number, input: LeaseInput) =>
      json("inputs", savedInputSchema, "PATCH", { expectedInputVersion, input }),
    generate: (inputVersion: number, conditionsVersion: number) =>
      json("generate", generatedSchema, "POST", { inputVersion, conditionsVersion }),
    document: () => json("document", documentSchema),
    htmlUrl: root + "html",
    prepare: (key: string, body: SigningBody) =>
      json("prepare", z.object({ prepared: z.literal(true) }), "POST", { key, body }),
    issue: () => json("issue", challengeSchema, "POST", {}),
    qr: () => json("qr", qrSchema, "POST", {}),
    confirm: () => json("confirm", confirmationSchema, "POST", {}),
    result: () => json("result", resultSchema),
    async download() {
      const response = await request("pdf");
      if (response.headers.get("content-type")?.split(";")[0] !== "application/pdf")
        throw new LeaseError("PDF_READ_FAILED", 502);
      const url = URL.createObjectURL(await response.blob()),
        link = document.createElement("a");
      link.href = url;
      link.download = "홈투게더-임대차-계약서.pdf";
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    },
  };
}
export type LeaseClient = ReturnType<typeof leaseClient>;
export interface PageAccess {
  flow: string;
  csrf: string;
  authenticated: boolean;
  last4: string;
  purpose: "access" | "copy";
  attempt: {
    documentHash: string;
    documentVersion: number;
    consentVersion: string;
    issued: boolean;
  } | null;
}
export async function fetchLeaseView(api: LeaseClient, purpose: PageAccess["purpose"]) {
  const [summary, result] = await Promise.all([api.summary(), api.result()]);
  const saved = purpose === "access" && result.status !== "closed" ? await api.inputs() : null;
  const document =
    result.status === "in_progress" && summary.currentDocumentVersion !== null
      ? await api.document()
      : null;
  return { summary, result, saved, document };
}
export type LeaseView = Awaited<ReturnType<typeof fetchLeaseView>>;
export function messageFor(error: unknown) {
  if (!(error instanceof LeaseError)) return "연결 상태를 확인한 뒤 다시 시도해 주세요.";
  switch (error.code) {
    case "ACCESS_DENIED":
      return "입력한 번호와 계약 링크를 다시 확인해 주세요.";
    case "ACCESS_EXPIRED":
      return "열람 시간이 지났어요. 계약 링크에서 다시 확인해 주세요.";
    case "ACCESS_RATE_LIMITED":
      return "확인 요청이 많아요. 잠시 후 다시 시도해 주세요.";
    case "SIGNING_RATE_LIMITED":
      return "인증 요청이 너무 많아 잠시 진행을 제한하고 있어요.";
    case "QR_RATE_LIMITED":
      return "잠시 후 인증 화면으로 다시 돌아가 주세요. 이미 문자를 보냈다면 인증 확인을 눌러 주세요.";
    case "OCTOMO_RATE_LIMITED":
      return "문자 인증 서비스에 요청이 많아요. 잠시 후 다시 시도해 주세요.";
    case "TEMPLATE_NOT_READY":
      return "계약서 양식을 준비하고 있어요. 담당자에게 문의해 주세요.";
    case "DOCUMENT_DAY_CHANGED":
      return "날짜가 바뀌었어요. 계약서 확인하기를 다시 눌러 주세요.";
    case "DOCUMENT_VERSION_MISMATCH":
    case "DOCUMENT_NOT_READY":
      return "계약 내용이 바뀌었어요. 최신 계약서를 다시 확인해 주세요.";
    case "PDF_NOT_READY":
      return "계약서 사본을 준비하고 있어요. 잠시 후 다시 확인해 주세요.";
    case "PDF_READ_FAILED":
      return "계약서 사본을 열지 못했어요. 다시 시도하거나 담당자에게 문의해 주세요.";
    case "INPUT_INVALID":
      return "입력 항목의 형식과 길이를 확인해 주세요.";
    case "VERSION_CONFLICT":
      return "다른 화면에서 저장한 내용이 있어요. 최신 정보를 확인해 주세요.";
    default:
      return "지금은 요청을 완료할 수 없어요. 잠시 후 다시 시도해 주세요.";
  }
}
