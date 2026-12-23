import { z } from "zod";

const version = z.number().int().nonnegative();
const date = z.iso.date();
const timestamp = z.iso.datetime({ offset: true });
export const lastFourSchema = z.string().regex(/^\d{4}$/);
export const spaceSchema = z.enum([
  "entrance",
  "living_room",
  "kitchen",
  "bathroom",
  "laundry_space",
  "other",
]);
export const facilitySchema = z.enum(["washer", "other"]);
const name = z.string().trim().min(1).max(100);
const address = z.string().trim().min(1).max(1000);
export const leaseInputSchema = z
  .strictObject({
    address,
    rentedRoomCount: z.number().int().min(1).max(100),
    rentedRoomDescription: address,
    sharedSpaces: z.array(spaceSchema),
    facilities: z.array(facilitySchema),
    otherSharedSpace: name,
    otherFacility: name,
    hostName: name,
    hostAddress: address,
    hostBirthDate: date,
    contactPhone: z.string().regex(/^010\d{8}$/),
    bankName: name,
    accountNumber: z.string().regex(/^\d{6,30}$/),
    accountHolder: name,
  })
  .partial();

export const savedInputSchema = z.object({ inputVersion: version, input: leaseInputSchema });
export const saveInputSchema = z.strictObject({
  expectedInputVersion: version,
  input: leaseInputSchema,
});
export const generationSchema = z.strictObject({
  inputVersion: version,
  conditionsVersion: version,
});
export const summarySchema = z.object({
  id: z.uuid(),
  status: z.enum(["in_progress", "closed", "completed"]),
  version,
  monthlyRentKrw: version,
  depositKrw: version,
  inputVersion: version,
  conditionsVersion: version,
  contractStartDate: date.nullable(),
  contractEndDate: date.nullable(),
  currentDocumentVersion: version.nullable(),
});
const hash = z.string().regex(/^[a-f\d]{64}$/);
export const generatedSchema = z.object({
  documentVersion: version,
  documentHash: hash,
  startDate: date,
  endDate: date,
  companySignedAt: timestamp,
});
export const documentSchema = generatedSchema.extend({
  consentVersion: name,
  consentText: z.string().min(1),
});
export const signingBodySchema = z.strictObject({
  documentVersion: version,
  documentHash: hash,
  consentVersion: name,
  accepted: z.literal(true),
  presentation: z.enum(["mobile", "desktop"]),
});
const qrImage = z
  .string()
  .max(400000)
  .regex(/^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);
export const qrSchema = z.object({ qrCode: qrImage, qrStatus: z.literal("ready") });
export const challengeSchema = z.object({
  challengeId: z.uuid(),
  code: z.string().regex(/^\d{6}$/),
  receiver: z.string().regex(/^[\d-]+$/),
  smsUri: z.string().regex(/^sms:[\d-]+\?body=\d{6}$/),
  smsUriIos: z.string().regex(/^sms:[\d-]+&body=\d{6}$/),
  nextIssueAt: timestamp,
  expiresAt: timestamp,
  qrStatus: z.enum(["not_requested", "unavailable", "ready"]),
  qrCode: qrImage.optional(),
});
const completedSchema = z.object({
  status: z.literal("completed"),
  completedAt: timestamp,
  documentVersion: version,
  pdfStatus: z.enum(["queued", "running", "retry", "needs_attention", "ready"]),
});
export const resultSchema = z.discriminatedUnion("status", [
  completedSchema,
  z.object({ status: z.literal("in_progress") }),
  z.object({ status: z.literal("closed") }),
]);
export const confirmationSchema = z.discriminatedUnion("status", [
  completedSchema,
  z.object({ status: z.literal("waiting"), nextCheckAt: timestamp }),
]);

export type LeaseInput = z.infer<typeof leaseInputSchema>;
export type SavedInput = z.infer<typeof savedInputSchema>;
export type LeaseSummary = z.infer<typeof summarySchema>;
export type LeaseDocument = z.infer<typeof documentSchema>;
export type SigningBody = z.infer<typeof signingBodySchema>;
export type Challenge = z.infer<typeof challengeSchema>;
export type LeaseResult = z.infer<typeof resultSchema>;
