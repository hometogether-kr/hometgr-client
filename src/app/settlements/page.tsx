import { notFound } from "next/navigation";
import { z } from "zod";

import { SettlementManagementPage } from "@/pages-layer/contract-management";

const querySchema = z.object({ contractId: z.uuid().optional(), roundId: z.uuid().optional() });

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ contractId?: string | string[]; roundId?: string | string[] }>;
}) {
  const query = querySchema.safeParse(await searchParams);
  if (!query.success || (query.data.roundId && !query.data.contractId)) notFound();

  return (
    <SettlementManagementPage
      role="student"
      contractId={query.data.contractId}
      recordId={query.data.roundId}
    />
  );
}
