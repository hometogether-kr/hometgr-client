"use client";

import Image from "next/image";
import type { ComponentType } from "react";
import { useMemo, useRef, useState } from "react";

import {
  MAX_LISTING_PHOTOS,
  MIN_LISTING_PHOTOS,
  photoTypes,
  type UploadRow,
} from "@/features/save-listing-draft";
import { BtnCta } from "@/shared/ui/btn-cta";
import { InfoBox } from "@/shared/ui/info-box";
import { useToast } from "@/shared/ui/toast";

import { ListingStepLayout, type ListingStepLayoutProps } from "../listing-step-layout";

/**
 * TODO: 사진 업로드 플레이스홀더 아이콘은 7일 후 만료되는 Figma 임시 URL입니다.
 * export해 public/icons 또는 public/figma에 커밋한 뒤 교체하세요.
 */
const FIGMA_TEMP_IC_PHOTO = "/figma/ic-photo-7ac1ef58.svg";

const GUIDE_LINES = [
  "방 전체가 잘 보이는 사진을 먼저 올려주세요.",
  "사진은 6장부터 20장까지 등록할 수 있어요.",
  "첫 번째 사진은 대표사진으로 보여요.",
  "마우스로 사진 클릭후 드래그하여 순서를 바꿀 수 있어요.",
  "추천 사진: 창문 혹은 채광이 보이는 사진, 욕실 사진, 사용 가능한 공용 공간 사진(주방, 세탁실 등), 출입 동선",
];

const MIN_PHOTOS = MIN_LISTING_PHOTOS;
const MAX_PHOTOS = MAX_LISTING_PHOTOS;
const MIN_PHOTOS_MESSAGE = `최소 ${MIN_PHOTOS}장의 사진을 필수로 등록해야합니다.`;

const ACCEPTED_PHOTO_TYPES_MESSAGE = "JPEG, PNG, WebP 형식의 사진만 업로드할 수 있어요.";

/** 서버에 저장된 초안 사진 */
export interface ListingStep8Photo {
  id: string;
  url: string;
}

export interface ListingStep8PageProps {
  presentation?: "registration" | "management";
  onChange?: (orderedPhotoIds: string[]) => void;
  Layout?: ComponentType<ListingStepLayoutProps>;
  /** 표시 순서대로 정렬된 저장 완료 사진 */
  photos?: readonly ListingStep8Photo[];
  onAddFiles?: (files: File[]) => void;
  onDeletePhoto?: (mediaId: string) => void;
  isDeleting?: boolean;
  isLoading?: boolean;
  onPrev?: () => void;
  /** 정렬된 사진 ID — 첫 번째가 대표 사진입니다. */
  onNext?: (orderedPhotoIds: string[]) => void;
  uploads?: readonly UploadRow[];
  onRetry?: (index: number) => void;
  onDismiss?: (index: number) => void;
  isUploading?: boolean;
  isSaving?: boolean;
}

function orderSavedPhotos(
  orderedPhotoIds: readonly string[],
  savedPhotos: readonly ListingStep8Photo[],
): readonly ListingStep8Photo[] {
  const savedById = new Map(savedPhotos.map((photo) => [photo.id, photo]));
  const ordered = orderedPhotoIds
    .map((photoId) => savedById.get(photoId))
    .filter((photo): photo is ListingStep8Photo => photo !== undefined);
  const orderedIds = new Set(ordered.map((photo) => photo.id));
  const added = savedPhotos.filter((photo) => !orderedIds.has(photo.id));

  return [...ordered, ...added];
}

/**
 * 8단계 · 사진 업로드 (Figma: node 420:7100 · 420:7141)
 *
 * - 사진 없음: 점선 드롭존
 * - 사진 있음: 180px 카드 그리드(첫 장에 "대표 사진" 배지) + 추가 버튼
 * - 드래그로 순서 변경
 */
export function ListingStep8Page({
  presentation = "registration",
  Layout = ListingStepLayout,
  onChange,
  photos: savedPhotos = [],
  onAddFiles,
  onDeletePhoto,
  isDeleting = false,
  isLoading = false,
  onPrev,
  onNext,
  uploads = [],
  onRetry,
  onDismiss,
  isUploading = false,
  isSaving = false,
}: ListingStep8PageProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [orderedPhotoIds, setOrderedPhotoIds] = useState<readonly string[]>(() =>
    savedPhotos.map((photo) => photo.id),
  );
  const [submitted, setSubmitted] = useState(false);
  const dragIndex = useRef<number | null>(null);
  const { showToast } = useToast();
  const photos = useMemo(
    () => orderSavedPhotos(orderedPhotoIds, savedPhotos),
    [orderedPhotoIds, savedPhotos],
  );

  const failed = uploads.some((row) => row.status === "실패");
  const isBusy = failed || isUploading || isSaving || isDeleting || isLoading;
  const hasError = photos.length < MIN_PHOTOS;

  const handleNext = () => {
    if (isBusy) return;
    setSubmitted(true);
    if (hasError) {
      showToast(MIN_PHOTOS_MESSAGE, { variant: "error" });
      return;
    }
    onNext?.(photos.map((photo) => photo.id));
  };

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || isBusy) return;

    const selectedFiles = Array.from(fileList);
    if (presentation === "registration") {
      onAddFiles?.(selectedFiles);
      return;
    }
    const files = selectedFiles
      .filter((file) => photoTypes.includes(file.type))
      .slice(0, MAX_PHOTOS - photos.length);
    if (files.length !== selectedFiles.length) {
      showToast(ACCEPTED_PHOTO_TYPES_MESSAGE, { variant: "error" });
    }
    if (files.length > 0) onAddFiles?.(files);
  };

  const reorder = (from: number, to: number) => {
    if (isBusy) return;
    const next = photos.map((photo) => photo.id);
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setOrderedPhotoIds(next);
    onChange?.(next);
  };

  return (
    <Layout
      step={8}
      title="사용할 공간의 사진과 영상을 업로드해주세요"
      description="방의 분위기가 잘 보이는 사진일수록 입주자가 더 안심하고 선택할 수 있어요."
      onPrev={() => {
        if (isUploading) showToast("사진 업로드가 끝난 뒤 이동해 주세요.", { variant: "error" });
        else if (!isSaving && !isDeleting && !isLoading) onPrev?.();
      }}
      onNext={handleNext}
      nextDisabled={isBusy}
      autoSaving={isUploading || isSaving || isDeleting}
    >
      {submitted && hasError && (
        <p className="w-full pb-1 text-[13px] leading-[1.4] font-medium text-system-error">
          {MIN_PHOTOS_MESSAGE}
        </p>
      )}
      <div className="flex w-full flex-col items-center gap-2">
        {(isUploading || failed) && (
          <ul aria-label="사진 업로드 상태" className="flex w-full flex-col gap-2">
            {uploads.map((row) =>
              !row.mediaId || photos.some((photo) => photo.id === row.mediaId) ? (
                <li
                  key={row.id}
                  className="flex flex-wrap items-center gap-2 rounded-lg bg-grayscale-50 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{row.name}</span>
                  <span aria-live="polite">{row.status}</span>
                  {row.status === "업로드 중" && (
                    <progress
                      className="w-20 accent-primary-500"
                      aria-label={row.name}
                      max={1}
                      value={row.progress}
                    />
                  )}
                  {row.status === "실패" && (
                    <>
                      {row.retryable && (
                        <button
                          type="button"
                          className="min-h-11 font-semibold text-primary-600"
                          disabled={isUploading}
                          onClick={() => onRetry?.(row.id)}
                        >
                          재시도
                        </button>
                      )}
                      <button
                        type="button"
                        className="min-h-11"
                        disabled={isUploading}
                        onClick={() => onDismiss?.(row.id)}
                      >
                        제외
                      </button>
                      <span className="w-full text-system-error">{row.error}</span>
                    </>
                  )}
                </li>
              ) : null,
            )}
          </ul>
        )}
        {photos.length === 0 ? (
          <div className="flex min-h-[257px] w-full items-center justify-center rounded-[10px] border border-dashed border-grayscale-400 px-4 py-[120px]">
            <div className="flex w-[92px] flex-col items-center gap-5">
              <span className="block size-10" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- 임시 Figma 에셋, 커밋된 SVG로 교체 예정 */}
                <img alt="" src={FIGMA_TEMP_IC_PHOTO} className="block size-full max-w-none" />
              </span>
              <BtnCta
                variant="stroke"
                size="xs"
                className="w-full"
                disabled={isBusy}
                onClick={() => inputRef.current?.click()}
              >
                사진 업로드
              </BtnCta>
            </div>
          </div>
        ) : (
          <ul className="grid w-full grid-cols-2 gap-3 md:flex md:flex-wrap md:gap-4">
            {photos.map((photo, index) => (
              <li
                key={photo.id}
                tabIndex={0}
                aria-label={`매물 사진 ${index + 1}, Alt와 방향키로 순서 변경`}
                onKeyDown={(event) => {
                  if (!event.altKey || isBusy) return;
                  const target =
                    event.key === "ArrowLeft"
                      ? index - 1
                      : event.key === "ArrowRight"
                        ? index + 1
                        : index;
                  if (target === index || target < 0 || target >= photos.length) return;
                  event.preventDefault();
                  reorder(index, target);
                }}
                draggable={!isBusy}
                onDragStart={() => {
                  dragIndex.current = index;
                }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragIndex.current !== null) reorder(dragIndex.current, index);
                  dragIndex.current = null;
                }}
                className="relative aspect-square w-full cursor-grab overflow-hidden rounded-[10px] md:size-[180px]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- 사용자가 업로드한 로컬 파일 미리보기 */}
                <img
                  alt={`매물 사진 ${index + 1}`}
                  src={photo.url}
                  className="size-full object-cover"
                />
                <button
                  type="button"
                  aria-label={"매물 사진 " + (index + 1) + " 삭제"}
                  disabled={isBusy || !onDeletePhoto}
                  draggable={false}
                  onClick={() => onDeletePhoto?.(photo.id)}
                  className="absolute top-0 right-0 flex size-11 items-center justify-center rounded-full p-2 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Image
                    src="/icons/ic-photo-delete.svg"
                    alt=""
                    width={28}
                    height={28}
                    className="size-7"
                    draggable={false}
                  />
                </button>
                {index === 0 && (
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-center bg-primary-500 py-2 text-base leading-[1.5] font-bold text-white">
                    {presentation === "management" ? "대표" : "대표 사진"}
                  </span>
                )}
              </li>
            ))}
            {photos.length < MAX_PHOTOS && (
              <li className="flex aspect-square w-full items-center justify-center rounded-[10px] border border-dashed border-grayscale-400 md:size-[180px]">
                {presentation === "management" ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => inputRef.current?.click()}
                    className="flex size-full flex-col items-center justify-center gap-4 rounded-[10px] text-base text-grayscale-500 focus-visible:outline-2 focus-visible:outline-primary-500 disabled:opacity-50"
                  >
                    <Image
                      src="/images/listing-management/add-photo-plus.svg"
                      width={20.1}
                      height={20.1}
                      alt=""
                    />
                    사진 추가
                  </button>
                ) : (
                  <BtnCta
                    variant="stroke"
                    size="xs"
                    disabled={isBusy}
                    onClick={() => inputRef.current?.click()}
                  >
                    사진 추가
                  </BtnCta>
                )}
              </li>
            )}
          </ul>
        )}
        <input
          ref={inputRef}
          type="file"
          accept={presentation === "registration" ? "image/*" : photoTypes.join(",")}
          multiple
          disabled={isBusy}
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <InfoBox title="안내" className="w-full">
          <ul className="flex flex-col">
            {GUIDE_LINES.map((line) => (
              <li key={line}>· {line}</li>
            ))}
          </ul>
        </InfoBox>
      </div>
    </Layout>
  );
}
