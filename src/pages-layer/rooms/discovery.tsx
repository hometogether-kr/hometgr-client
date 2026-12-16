import Link from "next/link";

import { getSelectedRegion } from "@/domains/region";
import {
  DiscoveryHeader,
  discoverySchema,
  districtPlace,
  hrefFor,
  Results,
} from "@/features/discover-rooms";
import type { RoomFilter } from "@/features/filter-rooms";
import { Footer } from "@/widgets/footer";
export function Discovery({
  params,
  filter,
}: {
  params: Record<string, string | string[] | undefined>;
  filter: RoomFilter;
}) {
  const parsed = discoverySchema.safeParse(params);
  const q = parsed.data;
  const region = getSelectedRegion(filter.sido, filter.sigungu);
  if (q && region && !q.place) q.place = districtPlace(region.name);
  if (q && filter.minTerm && !q.months)
    q.months = { months1: 1, months3: 3, months6: 6, year1Plus: 12 }[filter.minTerm];
  return (
    <>
      <DiscoveryHeader />
      {q ? (
        <Results key={hrefFor(q)} initial={q} />
      ) : (
        <main className="site-container py-16" role="alert">
          검색 조건에 잘못된 값이 있어요.{" "}
          <Link href="/rooms" className="underline">
            새로 검색하기
          </Link>
        </main>
      )}
      <Footer />
    </>
  );
}
