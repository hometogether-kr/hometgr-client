import { z } from "zod";

import { authOwnerResponseDtoSchema } from "@/domains/user";

const returnTargetSchema = z.object({ kind: z.enum(["listing", "hostDraft"]), id: z.uuid() });
export type ReturnTarget = z.infer<typeof returnTargetSchema>;

export const attemptSchema = z.object({
  attemptId: z.uuid(),
  status: z.enum(["PENDING", "COMPLETED", "CANCELED", "EXPIRED"]),
  missing: z.array(z.string()).default([]),
  returnTo: returnTargetSchema.nullish(),
});

export const startedAttemptSchema = attemptSchema.extend({
  status: z.literal("PENDING"),
  expiresAt: z.iso.datetime({ offset: true }),
  authorizePath: z.literal("/auth/kakao"),
});
export type StartedAttempt = z.infer<typeof startedAttemptSchema>;

// 신규 가입 미완료와 취소 응답은 로그인 토큰을 포함하지 않는다.
export const syncCallbackSchema = z.discriminatedUnion("flowStatus", [
  attemptSchema.extend({ flowStatus: z.literal("SIGNUP_PENDING"), status: z.literal("PENDING") }),
  attemptSchema.extend({
    ...authOwnerResponseDtoSchema.shape,
    flowStatus: z.literal("CONSENT_REQUIRED"),
    status: z.literal("PENDING"),
  }),
  attemptSchema.extend({
    ...authOwnerResponseDtoSchema.shape,
    flowStatus: z.literal("COMPLETED"),
    status: z.literal("COMPLETED"),
  }),
  z.object({ flowStatus: z.literal("CANCELED"), attemptId: z.uuid() }),
]);

export const legacyCallbackSchema = authOwnerResponseDtoSchema.extend({
  flowStatus: z.never().optional(),
});
