"use client";

import { useRouter } from "next/navigation";

import { findSearchRegion } from "@/domains/region";
import { EMPTY_ROOM_FILTER, getRoomRegionFilter, useRoomFilter } from "@/features/filter-rooms";
import type { MockRoomSourceOptions } from "@/features/preview-rooms";
import { RoomRegionSearch } from "@/widgets/room-region-search";

import { guestMapHref } from "../model/map-href";

import styles from "./web.module.css";

export function GuestRoomSearch({ previewOptions }: { previewOptions?: MockRoomSourceOptions }) {
  const router = useRouter();
  const { commitFilter } = useRoomFilter(EMPTY_ROOM_FILTER, { preview: Boolean(previewOptions) });
  return (
    <div className={styles.searchForm}>
      <RoomRegionSearch
        layout="main"
        previewOptions={previewOptions}
        onSearch={(value) => {
          const region = value ? findSearchRegion(value) : undefined;
          if (!region) return;
          if (previewOptions) {
            commitFilter({ ...EMPTY_ROOM_FILTER, ...getRoomRegionFilter(region) });
            return;
          }
          router.push(guestMapHref(region));
        }}
      />
    </div>
  );
}
