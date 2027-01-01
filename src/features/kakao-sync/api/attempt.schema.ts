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
    // 이전 서버의 완료 응답에 구분값이 없으면 가입 안내 없이 로그인만 완료한다.
    isNewMember: z.boolean().default(false),
  }),
  z.object({ flowStatus: z.literal("CANCELED"), attemptId: z.uuid() }),
]);

export const legacyCallbackSchema = authOwnerResponseDtoSchema.extend({
  flowStatus: z.never().optional(),
  autoLoginStatus: z.never().optional(),
});

export const autoCallbackSchema = z.discriminatedUnion("autoLoginStatus", [
  authOwnerResponseDtoSchema.extend({
    autoLoginStatus: z.literal("COMPLETED"),
    onboardingRequired: z.literal(false),
    user: authOwnerResponseDtoSchema.shape.user.extend({ role: z.enum(["student", "host"]) }),
    flowStatus: z.never().optional(),
  }),
  z.object({
    autoLoginStatus: z.literal("MANUAL_LOGIN_REQUIRED"),
    reason: z.enum(["NOT_REGISTERED", "CONSENT_REQUIRED", "AUTHENTICATION_FAILED"]),
  }),
]);
