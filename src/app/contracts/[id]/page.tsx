import { notFound } from "next/navigation";
import { z } from "zod";

import { ContractDetailPage } from "@/pages-layer/contract-management";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const result = z.uuid().safeParse((await params).id);
  if (!result.success) notFound();

  return <ContractDetailPage contractId={result.data} role="student" />;
}
