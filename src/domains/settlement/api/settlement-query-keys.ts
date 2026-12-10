export const settlementQueryKeys = {
  student: (userId: string) => ["settlements", userId, "student"] as const,
  host: (userId: string) => ["settlements", userId, "host"] as const,
  rounds: (userId: string, contractId: string) =>
    [...settlementQueryKeys.student(userId), "rounds", contractId] as const,
  paymentStatus: (userId: string, roundId: string) =>
    [...settlementQueryKeys.student(userId), "payment-status", roundId] as const,
  receipt: (userId: string, roundId: string) =>
    [...settlementQueryKeys.student(userId), "receipt", roundId] as const,
  payouts: (userId: string) => [...settlementQueryKeys.host(userId), "payouts"] as const,
  payout: (userId: string, payoutId: string) =>
    [...settlementQueryKeys.payouts(userId), payoutId] as const,
};
