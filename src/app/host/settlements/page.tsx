import { notFound } from "next/navigation";
import { z } from "zod";

import { SettlementManagementPage } from "@/pages-layer/contract-management";

const querySchema = z.object({ contractId: z.uuid().optional(), payoutId: z.uuid().optional() });

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ contractId?: string | string[]; payoutId?: string | string[] }>;
}) {
  const query = querySchema.safeParse(await searchParams);
  if (!query.success || (query.data.payoutId && !query.data.contractId)) notFound();

  return (
    <SettlementManagementPage
      role="host"
      contractId={query.data.contractId}
      recordId={query.data.payoutId}
    />
  );
}
