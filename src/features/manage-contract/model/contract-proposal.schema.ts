import { z } from "zod";

export const CONTRACT_MAX_AMOUNT = 2_147_483_647;
export const CONTRACT_MAX_MONTHS = 108_000;

const amountSchema = z.int().min(0).max(CONTRACT_MAX_AMOUNT);

export const contractProposalSchema = z.object({
  listingTermsVersion: z.int().min(1).max(2_147_483_647),
  startDate: z.iso.date(),
  durationMonths: z.int().min(1).max(CONTRACT_MAX_MONTHS),
  occupantCount: z.int().min(1),
  depositKrw: amountSchema,
  monthlyTotalKrw: amountSchema,
  monthlyRentKrw: amountSchema.optional(),
  maintenanceFeeKrw: amountSchema.optional(),
  message: z.string().max(1000).optional(),
});

export type ContractProposal = z.infer<typeof contractProposalSchema>;
