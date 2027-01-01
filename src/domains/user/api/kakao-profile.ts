import { z } from "zod";

import { apiRequest } from "@/shared/api";

export function getPrivateGender(signal: AbortSignal) {
  return apiRequest({
    path: "/me/private-profile/gender",
    signal,
    schema: z.object({ gender: z.enum(["female", "male"]).nullable() }),
  });
}

export function getKakaoContacts(signal: AbortSignal) {
  return apiRequest({
    path: "/me/kakao-sync/contact-confirmations",
    signal,
    schema: z.object({ email: z.email().nullable(), phone: z.string().min(1).nullable() }),
  });
}
