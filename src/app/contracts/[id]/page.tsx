import { notFound } from "next/navigation";
import { z } from "zod";

import { ContractDetailPage } from "@/pages-layer/contract-management";

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const [route, query] = await Promise.all([params, searchParams]);
  const result = z.uuid().safeParse(route.id);
  if (!result.success) notFound();

  const view = query.view === "edit" || query.view === "document" ? query.view : undefined;
  return (
    <ContractDetailPage key={view} contractId={result.data} role="student" initialView={view} />
  );
}
