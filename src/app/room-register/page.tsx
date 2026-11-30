import type { Metadata } from "next";

import { RoomRegisterPage } from "@/pages-layer/room-register";

export const metadata: Metadata = {
  title: "방 정보 등록",
  description: "집과 방 정보를 간편하게 등록하고 홈투게더 상담을 시작하세요.",
  alternates: { canonical: "https://hometogether.kr/room-register" },
};

export default function Page() {
  return <RoomRegisterPage />;
}
