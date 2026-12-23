"use client";

import { useRouter } from "next/navigation";

import { findSearchRegion } from "@/domains/region";
import { EMPTY_ROOM_FILTER, getRoomRegionFilter, useRoomFilter } from "@/features/filter-rooms";
import type { MockRoomSourceOptions } from "@/features/preview-rooms";
import { placeMapHref, PlaceSearch, usePlaceResults } from "@/features/search-place";
import { ROUTES } from "@/shared/config";
import { RoomRegionSearch } from "@/widgets/room-region-search";

import styles from "./web.module.css";

export function GuestRoomSearch({ previewOptions }: { previewOptions?: MockRoomSourceOptions }) {
  if (previewOptions) return <PreviewSearch previewOptions={previewOptions} />;
  return <HomePlaceSearch />;
}

function HomePlaceSearch() {
  const router = useRouter();
  const search = usePlaceResults("");
  return (
    <div className={styles.searchForm}>
      <PlaceSearch
        {...search.state}
        centered
        keyword={search.keyword}
        onDismiss={search.dismiss}
        onKeywordChange={search.change}
        onSearch={(value) => void search.search(value)}
        onRetry={() => void search.search(search.keyword, true)}
        onSelect={(place) => router.push(placeMapHref(place))}
        onEmptySearch={() => router.push(ROUTES.roomMap)}
      />
      {search.state.notice && (
        <p role="status" className="bg-white p-2 text-sm">
          {search.state.notice}
        </p>
      )}
    </div>
  );
}

function PreviewSearch({ previewOptions }: { previewOptions: MockRoomSourceOptions }) {
  const { commitFilter } = useRoomFilter(EMPTY_ROOM_FILTER, { preview: true });
  return (
    <div className={styles.searchForm}>
      <RoomRegionSearch
        layout="main"
        previewOptions={previewOptions}
        onSearch={(value) => {
          const region = value ? findSearchRegion(value) : undefined;
          if (region) commitFilter({ ...EMPTY_ROOM_FILTER, ...getRoomRegionFilter(region) });
        }}
      />
    </div>
  );
}
