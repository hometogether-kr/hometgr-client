"use client";

import { useState } from "react";

import type { RoomPhoto } from "@/domains/listing";
import { cn } from "@/shared/lib/cn";

import { PhotoGalleryLightbox } from "./photo-gallery-lightbox";

export interface PhotoGalleryMemberProps {
  photos: RoomPhoto[];
}

/* eslint-disable @next/next/no-img-element -- 원본 매물 사진, next/image 최적화 대상 아님 */

/**
 * 공개 사진 갤러리 (Figma: node 1222:45294)
 *
 * 대표 사진 1장 + 그리드 4장을 그대로 보여주고, 마지막 칸은 흐림 처리한 채
 * 남은 사진 수를 배지로 안내합니다. 아무 칸이나 누르면 라이트박스가 그
 * 사진부터 열립니다.
 */
export function PhotoGalleryMember({ photos }: PhotoGalleryMemberProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const activeIndex = lightboxIndex === null ? 0 : Math.min(lightboxIndex, photos.length - 1);
  const [main, ...rest] = photos;
  const grid = rest.slice(0, 4);
  const hiddenCount = photos.length - grid.length - 1;

  if (!main) {
    return (
      <div className="flex h-[280px] w-full items-center justify-center rounded-2xl bg-grayscale-70 text-headline-1 font-medium text-grayscale-400 md:h-[420px] md:rounded-3xl">
        등록된 사진이 없어요
      </div>
    );
  }

  return (
    <>
      <div className="relative flex h-[280px] w-full gap-3 overflow-hidden rounded-2xl md:h-[clamp(320px,28vw,540px)] md:rounded-3xl">
        <button
          type="button"
          onClick={() => setLightboxIndex(0)}
          aria-label={`매물 사진 ${photos.length}장 보기`}
          className="relative h-full min-w-0 flex-1 overflow-hidden"
        >
          <img alt={main.alt} src={main.url} className="block size-full object-cover" />
          {photos.length > 1 && (
            <span className="absolute right-4 bottom-4 rounded-full bg-black/60 px-3 py-1 text-white md:hidden">
              사진 {photos.length}장
            </span>
          )}
        </button>
        {grid.length > 0 && (
          <div
            className={cn(
              "hidden h-full w-1/2 shrink-0 gap-3 md:grid",
              grid.length > 1 && "grid-rows-2",
              grid.length > 2 && "grid-cols-2",
            )}
          >
            {grid.map((photo, index) => {
              const isLast = index === grid.length - 1;
              const photoIndex = index + 1;

              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(photoIndex)}
                  className={cn(
                    "relative overflow-hidden",
                    grid.length === 3 && index === 0 && "row-span-2",
                  )}
                >
                  <img
                    alt={photo.alt}
                    src={photo.url}
                    className={cn(
                      "block size-full object-cover",
                      isLast && hiddenCount > 0 && "blur-sm",
                    )}
                  />
                  {isLast && hiddenCount > 0 && (
                    <span className="absolute inset-0 flex items-center justify-center bg-grayscale-900/50">
                      <span className="rounded-full bg-white/20 px-5 py-2.5 text-headline-1 text-white">
                        제공 사진 <span className="font-semibold">{photos.length}장</span>
                      </span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <PhotoGalleryLightbox
        open={lightboxIndex !== null}
        photos={photos}
        index={activeIndex}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxIndex(null)}
      />
    </>
  );
}
