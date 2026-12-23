"use client";

import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useState } from "react";

import { formatRoomPrice } from "../model/format-room-price";
import type { Room } from "../model/room";
import {
  CARD_BUILDING_LABEL,
  GENDER_PREFERENCE_LABEL,
  ROOM_AREA_LABEL,
} from "../model/room-options";
import { getMoveInBadge } from "./room-availability-chip";

interface RoomCardProps {
  room: Room;
  href: string;
  onNavigate?: () => void;
  /** 첫 행(4장)만 true — LCP 최적화 (설계 §6.1) */
  priority?: boolean;
  mapState?: {
    matchesFilter: boolean;
    selected: boolean;
    clearButton: ReactNode;
  };
}

const tagStyle = "inline-flex items-center rounded-[2px] bg-[#f4f5f5] px-2 py-1 text-[#778292]";

function RoomTags({ room }: { room: Room }) {
  const { preferredGender: gender, buildingType, areaRange } = room;
  if (!gender && !buildingType && !areaRange) return null;

  return (
    <div className="flex flex-wrap gap-[7px] text-xs leading-[1.4] font-semibold tracking-[0.01em]">
      {gender &&
        (gender === "any" ? (
          <span className={tagStyle}>{GENDER_PREFERENCE_LABEL[gender]}</span>
        ) : (
          <span
            className={`inline-flex items-center gap-[5px] rounded-[2px] py-1 pr-2 pl-1.5 ${gender === "female" ? "bg-[#ffe8e8] text-[#ff7b7b]" : "bg-[#e9f2ff] text-primary-500"}`}
          >
            <Image src={`/icons/room/${gender}.svg`} alt="" width={14} height={14} />
            {gender === "female" ? "여성만 입주가능" : "남성만 입주가능"}
          </span>
        ))}
      {buildingType && <span className={tagStyle}>{CARD_BUILDING_LABEL[buildingType]}</span>}
      {areaRange && <span className={tagStyle}>{ROOM_AREA_LABEL[areaRange]}</span>}
    </div>
  );
}

export function RoomCard({ room, href, priority = false, onNavigate, mapState }: RoomCardProps) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const badge = getMoveInBadge(room, "card");
  const dimmed = mapState && !mapState.matchesFilter && !mapState.selected;
  return (
    <li
      className={mapState ? "relative min-w-0 scroll-mt-4 [overflow-wrap:anywhere]" : "min-w-0"}
      id={`room-card-${room.id}`}
    >
      <Link
        href={href}
        onNavigate={onNavigate}
        prefetch={false}
        className={`group block rounded-2xl focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:outline-none ${dimmed ? "opacity-18 focus-visible:opacity-100" : ""}`}
      >
        {mapState?.selected && <span className="sr-only">선택한 위치의 매물 </span>}
        <div
          className={`relative aspect-[365/255] w-full overflow-hidden rounded-2xl after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] ${mapState?.selected ? "after:border-4 after:border-[#9dc6ff]" : "after:border after:border-[#c6c9cd]"}`}
        >
          {room.thumbnailUrl && room.thumbnailUrl !== failedPhoto ? (
            <Image
              src={room.thumbnailUrl}
              onError={() => setFailedPhoto(room.thumbnailUrl)}
              alt={`${room.buildingName} 대표 사진`}
              fill
              unoptimized
              priority={priority}
              className="object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full w-full items-center justify-center bg-grayscale-200 text-label-1 font-medium text-grayscale-400"
            >
              사진 준비 중
            </div>
          )}
          <span
            className={
              mapState && badge.immediate
                ? "absolute top-[15px] left-[15px] rounded-full border-[0.7px] border-[#8db2ff] bg-[linear-gradient(148.32deg,#227dff_26.428%,#144b99_73.572%)] px-3 py-1.5 text-sm leading-[1.5] font-bold tracking-[-0.005em] text-[#fcfcfd]"
                : `absolute top-4 left-4 rounded-full px-3 py-1.5 text-label-1 font-bold tracking-[-0.005em] ring-1 ${badge.immediate ? "ring-[#8db2ff]" : "ring-[#c6c9cd]"} ${badge.color}`
            }
          >
            {badge.label}
          </span>
        </div>
        <div className="mt-[18px] flex flex-col gap-4 px-1.5 break-words text-[#1c222b] [&>p]:[text-box:trim-both_cap_alphabetic]">
          <h3 className="text-headline-1 font-normal tracking-[-0.03em] text-[#566171] [text-box:trim-both_cap_alphabetic]">
            {room.buildingName}
          </h3>
          <p className="text-2xl leading-[1.4] font-bold tracking-[-0.01em]">
            {formatRoomPrice(room.monthlyRent)}
          </p>
          <RoomTags room={room} />
          {room.neighborhood && room.neighborhood !== room.buildingName && (
            <p className="text-sm leading-[1.5] font-medium tracking-[-0.04em] text-[#778292]">
              {room.neighborhood}
            </p>
          )}
          {(badge.immediate || badge.scheduled) && (
            <p
              aria-hidden="true"
              className={`text-[15px] leading-[1.45] font-bold tracking-[-0.005em] ${badge.immediate ? "text-primary-500" : ""}`}
            >
              {badge.label}
            </p>
          )}
        </div>
      </Link>
      {mapState?.selected && mapState.clearButton}
    </li>
  );
}
