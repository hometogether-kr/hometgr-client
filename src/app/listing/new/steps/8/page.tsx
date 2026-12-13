"use client";

import { useMemo, useRef } from "react";

import { draftFormSchemas, restoreDraftForm, useDraftPhotos } from "@/features/save-listing-draft";
import { ListingStep8Page } from "@/pages-layer/listing-step-8-photos";
import { ApiError } from "@/shared/api";
import { useToast } from "@/shared/ui/toast";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { uploadPhotos, isUploading, deletePhoto, isDeleting } = useDraftPhotos(draft.draftId);
  const actionPending = useRef(false);
  const { showToast } = useToast();

  const photos = useMemo(() => {
    const { values } = restoreDraftForm(draft, 9, draftFormSchemas[9]);
    const byId = new Map(draft.photos.map((photo) => [photo.id, photo]));
    const ids = new Set([...values.mediaIds, ...byId.keys()]);
    return Array.from(ids).flatMap((id) => {
      const photo = byId.get(id);
      return photo ? [{ id, url: photo.readUrl }] : [];
    });
  }, [draft]);

  /*
   * 사진은 다음 단계로 넘어갈 때가 아니라 고르는 즉시 업로드합니다.
   * 9단계 저장은 업로드된 미디어 ID만 참조하기 때문입니다.
   */
  const handleAddFiles = async (files: File[]) => {
    if (!draft || actionPending.current) return;
    actionPending.current = true;

    try {
      await uploadPhotos({ expectedVersion: draft.version, files });
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : "사진을 올리지 못했습니다.", {
        variant: "error",
      });
    } finally {
      actionPending.current = false;
    }
  };

  const handleDeletePhoto = async (mediaId: string) => {
    if (!draft || actionPending.current) return;
    actionPending.current = true;
    try {
      await deletePhoto({ mediaId, expectedVersion: draft.version });
      showToast("사진을 삭제했습니다.", { variant: "success" });
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : "사진을 삭제하지 못했습니다.", {
        variant: "error",
      });
    } finally {
      actionPending.current = false;
    }
  };

  const handleNext = async (orderedPhotoIds: string[]) => {
    if (!draft || actionPending.current) return;
    actionPending.current = true;
    try {
      await saveAndGoNext({
        mediaIds: orderedPhotoIds,
        representativeMediaId: orderedPhotoIds[0],
      });
    } finally {
      actionPending.current = false;
    }
  };

  return (
    <ListingStep8Page
      photos={photos}
      isUploading={isUploading}
      isSaving={isSaving}
      isDeleting={isDeleting}
      onChange={(mediaIds) => onChange({ mediaIds, representativeMediaId: mediaIds[0] ?? null })}
      onDeletePhoto={(mediaId) => void handleDeletePhoto(mediaId)}
      onAddFiles={(files) => void handleAddFiles(files)}
      onPrev={goPrev}
      onNext={(values) => void handleNext(values)}
    />
  );
}
