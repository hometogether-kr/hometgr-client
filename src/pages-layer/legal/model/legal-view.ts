import { z } from "zod";

import { ROUTES } from "@/shared/config";

export type LegalArea = "service" | "privacy";
export type LegalQuery = Record<string, string | string[] | undefined>;

export const legalEffectiveDate = { iso: "2027-01-01", text: "2027년 1월 1일" } as const;

export const legalUrls = {
  service: ROUTES.terms,
  privacy: ROUTES.privacyPolicy,
  previousService: `${ROUTES.terms}?version=previous`,
  previousPrivacy: `${ROUTES.privacyPolicy}?version=previous`,
  collection: `${ROUTES.privacyPolicy}?tab=collection`,
  gender: `${ROUTES.privacyPolicy}?tab=gender`,
  location: `${ROUTES.terms}?tab=location`,
  marketing: `${ROUTES.privacyPolicy}?tab=marketing`,
};

export const privacyRetentionUrl = `${legalUrls.privacy}#article-4`;

const legalQuerySchema = z.object({
  version: z.enum(["draft", "previous"]).optional(),
  tab: z.enum(["collection", "gender", "location", "marketing"]).optional(),
});

export function getLegalView(area: LegalArea, query: LegalQuery): keyof typeof legalUrls {
  const result = legalQuerySchema.safeParse(query);
  if (!result.success) return area;

  const { tab, version } = result.data;
  if (tab && version) return area;
  if (version === "previous") return area === "service" ? "previousService" : "previousPrivacy";
  if (area === "service") return tab === "location" ? tab : area;
  return tab && tab !== "location" ? tab : area;
}
