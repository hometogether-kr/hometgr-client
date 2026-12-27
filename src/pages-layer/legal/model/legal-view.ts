import { z } from "zod";

import { ROUTES } from "@/shared/config";

export type LegalArea = "service" | "privacy";
export type LegalQuery = Record<string, string | string[] | undefined>;

export const legalUrls = {
  serviceDraft: ROUTES.terms,
  privacyDraft: ROUTES.privacyPolicy,
  service: `${ROUTES.terms}?version=previous`,
  privacy: `${ROUTES.privacyPolicy}?version=previous`,
  collection: `${ROUTES.privacyPolicy}?tab=collection`,
  gender: `${ROUTES.privacyPolicy}?tab=gender`,
  location: `${ROUTES.terms}?tab=location`,
  marketing: `${ROUTES.privacyPolicy}?tab=marketing`,
};

export const privacyRetentionUrl = `${legalUrls.privacyDraft}#article-4`;

const legalQuerySchema = z.object({
  version: z.enum(["draft", "previous"]).optional(),
  tab: z.enum(["collection", "gender", "location", "marketing"]).optional(),
});

export function getLegalView(area: LegalArea, query: LegalQuery): keyof typeof legalUrls {
  const defaultView = area === "service" ? "serviceDraft" : "privacyDraft";
  const result = legalQuerySchema.safeParse(query);
  if (!result.success) return defaultView;

  const { tab, version } = result.data;
  if (tab && version) return defaultView;
  if (version === "previous") return area;
  if (area === "service") return tab === "location" ? tab : defaultView;
  return tab && tab !== "location" ? tab : defaultView;
}
