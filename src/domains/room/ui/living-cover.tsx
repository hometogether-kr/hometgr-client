"use client";
import Image from "next/image";
import { useState } from "react";

import type { Room } from "../model/room";

export function LivingCover({ room }: { room?: Pick<Room, "id" | "livingRoomUrl"> }) {
  const url = room?.livingRoomUrl;
  const [failed, setFailed] = useState<string>();
  return (
    <span
      data-living-cover={room?.id ?? ""}
      className="relative grid size-full place-items-center bg-grayscale-50 text-center text-sm break-keep text-grayscale-600"
    >
      {url && failed !== url ? (
        <Image
          key={url}
          src={url}
          fill
          className="object-cover"
          unoptimized
          alt="거실"
          onError={() => setFailed(url)}
        />
      ) : (
        "거실 사진 준비 중"
      )}
    </span>
  );
}
