import { z } from "zod";

const moneySchema = z.int().nonnegative();
const dateSchema = z.iso.date();
const timestampSchema = z.iso.datetime({ offset: true });

const settlementRoundSchema = z.object({
  id: z.uuid(),
  roundNumber: z.int().positive(),
  isInitial: z.boolean(),
  period: z.object({ startDate: dateSchema, endDate: dateSchema }),
  dueDate: dateSchema,
  dueAt: timestampSchema.nullable(),
  amounts: z.object({
    depositKrw: moneySchema,
    monthlyTotalKrw: moneySchema,
    rentKrw: moneySchema.nullable(),
    maintenanceKrw: moneySchema.nullable(),
    feeKrw: moneySchema.nullable(),
    totalKrw: moneySchema.nullable(),
  }),
});

export const settlementRoundsPageSchema = z.object({
  items: z.array(settlementRoundSchema),
  meta: z.object({ totalPages: z.int().nonnegative() }),
});

export const settlementPaymentStatusSchema = z.object({
  roundId: z.uuid(),
  state: z.enum(["NOT_OPEN", "WAITING", "OVERDUE", "PAID", "EXPIRED", "CANCELLED"]),
  matchState: z.enum(["NONE", "PARTIAL", "MATCHED", "REVIEW_REQUIRED"]),
  matchedKrw: moneySchema,
  remainingKrw: moneySchema.nullable(),
  paidAt: timestampSchema.nullable(),
});

export const settlementReceiptSchema = settlementPaymentStatusSchema.extend({
  contractId: z.uuid(),
  roundNumber: z.int().positive(),
  amountKrw: moneySchema,
  method: z.enum(["BANK_TRANSFER", "NO_CHARGE"]),
});

const payoutSettlementSchema = z.object({
  contractId: z.uuid(),
  listingName: z.string(),
  roundNumber: z.int().positive(),
  tab: z.enum(["SCHEDULED", "COMPLETED"]),
  originalScheduledDate: dateSchema,
  retryScheduledDate: dateSchema.nullable(),
  expectedKrw: moneySchema,
  paidKrw: moneySchema,
  paidAt: timestampSchema.nullable(),
});

export const hostPayoutResponseSchema = z.object({
  id: z.uuid(),
  payoutStatus: z.enum(["scheduled", "processing", "completed", "failed", "onHold", "cancelled"]),
  settlement: payoutSettlementSchema.nullable(),
});

export type SettlementRound = z.infer<typeof settlementRoundSchema>;
export type SettlementPaymentStatus = z.infer<typeof settlementPaymentStatusSchema>;
export type SettlementReceipt = z.infer<typeof settlementReceiptSchema>;
export type HostPayoutResponse = z.infer<typeof hostPayoutResponseSchema>;
export type HostSettlementPayout = Pick<HostPayoutResponse, "id" | "payoutStatus"> &
  z.infer<typeof payoutSettlementSchema>;
