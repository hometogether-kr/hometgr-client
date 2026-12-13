import type { Metadata } from "next";

import { OnlineLeasePage } from "@/pages-layer/online-lease";
export const metadata: Metadata = {
  title: "온라인 임대차 계약",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ flow: string }> }) {
  const { flow } = await params;
  return <OnlineLeasePage flow={flow} />;
}
