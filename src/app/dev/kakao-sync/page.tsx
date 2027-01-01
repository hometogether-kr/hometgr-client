import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { KakaoSyncPreview } from "@/pages-layer/kakao-sync-preview";

export const metadata: Metadata = {
  title: "카카오싱크 미리보기",
  robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: PageProps<"/dev/kakao-sync">) {
  // 배포 미리보기는 프로덕션 빌드를 사용한다. 접근 여부는 서버 환경으로만 결정한다.
  const preview =
    process.env.NODE_ENV === "development" ||
    process.env.VERCEL_ENV === "preview" ||
    process.env.APP_BASE_URL === "https://dev.hometogether.kr";
  if (!preview) notFound();

  const { scenario } = await searchParams;
  return <KakaoSyncPreview scenario={typeof scenario === "string" ? scenario : undefined} />;
}
