"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { findSearchRegion } from "@/domains/region";
import { EMPTY_ROOM_FILTER, getRoomRegionFilter, useRoomFilter } from "@/features/filter-rooms";
import type { MockRoomSourceOptions } from "@/features/preview-rooms";
import { placeMapHref, PlaceSearch } from "@/features/search-place";
import { ROUTES } from "@/shared/config";
import { RoomRegionSearch } from "@/widgets/room-region-search";

import styles from "./web.module.css";

export function GuestRoomSearch({ previewOptions }: { previewOptions?: MockRoomSourceOptions }) {
  if (previewOptions) return <PreviewSearch previewOptions={previewOptions} />;
  return <HomePlaceSearch />;
}

function HomePlaceSearch() {
  const router = useRouter();
  const [keyword, setKeyword] = useState("");
  return (
    <div className={styles.searchForm}>
      <PlaceSearch
        centered
        keyword={keyword}

        onKeywordChange={setKeyword}
        onSelect={(place) => router.push(placeMapHref(place))}
        onEmptySearch={() => router.push(ROUTES.roomMap)}
      />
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
