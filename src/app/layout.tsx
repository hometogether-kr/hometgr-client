import type { Metadata, Viewport } from "next";

import { SessionHintProvider } from "@/domains/user";
import { MarketingAttributionObserver } from "@/features/capture-marketing-attribution";
import { KakaoAutoLoginProvider } from "@/features/kakao-sync";
import { canTryMemberLogin } from "@/features/kakao-sync/server";
import { KakaoSyncGate } from "@/pages-layer/kakao-sync";
import { hasSessionCookie } from "@/shared/api/server";
import { ToastProvider } from "@/shared/ui/toast";

import { QueryProvider } from "./query-provider";

import "./globals.css";

// 추후 next/font/local 사용
const PRETENDARD_CSS =
  "https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css";
const MATERIAL_SYMBOLS_CSS =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200";

export const metadata: Metadata = {
  title: {
    default: "홈투게더",
    template: "%s | 홈투게더",
  },
  description: "누군가에겐 남는 방, 누군가에겐 꼭 필요한 집. 홈투게더에서 시작하세요.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [authenticated, allowAutoLogin] = await Promise.all([
    hasSessionCookie(),
    canTryMemberLogin(),
  ]);

  return (
    <html lang="ko" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href={PRETENDARD_CSS} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={MATERIAL_SYMBOLS_CSS} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <SessionHintProvider authenticated={authenticated}>
          <KakaoAutoLoginProvider allowed={allowAutoLogin}>
            <QueryProvider>
              <ToastProvider>
                <MarketingAttributionObserver />
                <KakaoSyncGate>{children}</KakaoSyncGate>
              </ToastProvider>
            </QueryProvider>
          </KakaoAutoLoginProvider>
        </SessionHintProvider>
      </body>
    </html>
  );
}
