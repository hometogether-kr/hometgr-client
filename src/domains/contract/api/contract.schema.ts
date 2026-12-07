import { z } from "zod";

const moneySchema = z.int().nonnegative();
const versionSchema = z.int().positive();
const timestampSchema = z.iso.datetime({ offset: true });

export const contractPhaseSchema = z.enum([
  "REQUESTED",
  "RETURNED",
  "AGREEMENT_IN_PROGRESS",
  "PREPARING_MOVE_IN",
  "ACTIVE",
  "ENDED",
  "CANCELLED",
]);

const contractActionSchema = z.enum([
  "ACCEPT",
  "RETURN",
  "REJECT",
  "RESUBMIT",
  "WITHDRAW",
  "CANCEL_BEFORE_MOVE_IN",
  "VIEW_ADDRESS",
  "VIEW_DOCUMENT",
  "SUBMIT_CONSENT",
  "VIEW_BILLING",
  "CONTACT_SUPPORT",
]);

export const contractApplicationSchema = z.object({
  listingId: z.uuid(),
  listingName: z.string(),
  canRequest: z.boolean(),
  existingContractId: z.uuid().nullable(),
  existingContractSource: z.enum(["LEGACY", "MANAGEMENT"]).nullable(),
  defaults: z.object({
    listingTermsVersion: versionSchema,
    depositKrw: moneySchema,
    monthlyTotalKrw: moneySchema,
    monthlyRentKrw: moneySchema,
    maintenanceFeeKrw: moneySchema,
    minDurationMonths: z.int().positive(),
    maxOccupants: z.int().positive().nullable(),
    earliestStartDate: z.iso.date(),
    houseRules: z.array(z.string()),
    specialTerms: z.array(z.string()),
  }),
});

const contractSummarySchema = z.object({
  id: z.uuid(),
  listingId: z.uuid(),
  listingName: z.string(),
  counterpartyName: z.string(),
  phase: contractPhaseSchema,
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  requestedAt: timestampSchema,
});

export const contractListSchema = z.object({
  items: z.array(contractSummarySchema),
  page: z.int().positive(),
  size: z.int().positive(),
  total: z.int().nonnegative(),
});

const partyConsentSchema = z.object({
  submitted: z.boolean(),
  submittedAt: timestampSchema.nullable(),
  documentVersion: versionSchema.nullable(),
});

export const contractAgreementSchema = z.object({
  documentVersion: versionSchema,
  formedAt: timestampSchema.nullable(),
  student: partyConsentSchema,
  host: partyConsentSchema,
});

const contractTermsSchema = z.object({
  termsVersion: versionSchema,
  listingTermsVersion: versionSchema,
  durationMonths: z.int().positive(),
  occupantCount: z.int().positive(),
  startDate: z.iso.date(),
  endDate: z.iso.date(),
  depositKrw: moneySchema,
  monthlyTotalKrw: moneySchema,
  message: z.string().nullable(),
  houseRules: z.array(z.string()),
  specialTerms: z.array(z.string()),
  settlementPricing: z
    .object({
      rentKrw: moneySchema,
      maintenanceKrw: moneySchema,
      feeKrw: moneySchema.nullable(),
    })
    .optional(),
});

export const contractDetailSchema = contractSummarySchema.extend({
  responseDueAt: timestampSchema.nullable(),
  moveInCutoffAt: timestampSchema,
  cancellationReason: z.string().nullable(),
  agreement: contractAgreementSchema.nullable(),
  allowedActions: z.array(contractActionSchema),
  latestReason: z.object({ code: z.string(), reason: z.string().nullable() }).nullable(),
  terms: contractTermsSchema,
});

export const contractDocumentSchema = z.object({
  contractId: z.uuid(),
  terms: contractTermsSchema,
  agreement: contractAgreementSchema,
  consentItems: z.array(
    z.object({ id: z.string().min(1), text: z.string(), required: z.boolean() }),
  ),
});

export const contractBillingSchema = z.object({
  contractId: z.uuid(),
  initialPayment: z.object({
    items: z.array(
      z.object({
        invoiceId: z.uuid(),
        kind: z.enum(["DEPOSIT", "MONTHLY"]),
        amountKrw: moneySchema,
        confirmedKrw: moneySchema,
        outstandingKrw: moneySchema,
      }),
    ),
  }),
});

export const contractAddressSchema = z.object({
  roomId: z.uuid(),
  addressRoad: z.string().nullable(),
  addressJibun: z.string().nullable(),
  addressDetail: z.string().nullable(),
  buildingDong: z.string().nullable(),
  unitNumber: z.string().nullable(),
  floor: z.int().nullable(),
});

export type ContractRole = "student" | "host";
export type ContractPhase = z.infer<typeof contractPhaseSchema>;
export type ContractAction = z.infer<typeof contractActionSchema>;
export type ContractApplication = z.infer<typeof contractApplicationSchema>;
export type ContractDetail = z.infer<typeof contractDetailSchema>;
export type ContractDocument = z.infer<typeof contractDocumentSchema>;
export type ContractTerms = z.infer<typeof contractTermsSchema>;
export type ContractBilling = z.infer<typeof contractBillingSchema>;
