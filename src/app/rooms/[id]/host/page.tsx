import { notFound } from "next/navigation";

// 공개 상세에서 집주인 프로필 경로를 폐기했다. 매물도 다시 조회하지 않는다.
export default function Page() {
  notFound();
}
