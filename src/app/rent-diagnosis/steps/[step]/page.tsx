import { notFound } from "next/navigation";
import { z } from "zod";

import { RentDiagnosisPage } from "@/pages-layer/rent-diagnosis";

export default async function Page({ params }: { params: Promise<{ step: string }> }) {
  const step = z.enum(["1", "2", "3"]).safeParse((await params).step);
  if (!step.success) notFound();
  return <RentDiagnosisPage step={step.data === "1" ? 1 : step.data === "2" ? 2 : 3} />;
}
