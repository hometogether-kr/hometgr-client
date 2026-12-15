"use client";

import { useMemo, useRef } from "react";

import { draftFormSchemas, restoreDraftForm, useDraftPhotos } from "@/features/save-listing-draft";
import { ListingStep8Page } from "@/pages-layer/listing-step-8-photos";
import { ApiError } from "@/shared/api";
import { useToast } from "@/shared/ui/toast";
import { useListingDraftStep } from "@/widgets/listing-step-layout";

export default function Page() {
  const { draft, isSaving, saveAndGoNext, goPrev, onChange } = useListingDraftStep();
  const { uploads, deletePhoto, isDeleting } = useDraftPhotos(draft.draftId);
  const actionPending = useRef(false);
  const { showToast } = useToast();

  const photos = useMemo(() => {
    const { values } = restoreDraftForm(draft, 9, draftFormSchemas[9]);
    const byId = new Map(draft.photos.map((photo) => [photo.id, photo]));
    const uploaded = uploads.rows.flatMap((row) => (row.mediaId ? [row.mediaId] : []));
    const added = new Set(uploaded);
    const ids = new Set([
      ...values.mediaIds,
      ...Array.from(byId.keys()).filter((id) => !added.has(id)),
      ...uploaded,
    ]);
    return Array.from(ids).flatMap((id) => {
      const photo = byId.get(id);
      return photo ? [{ id, url: photo.readUrl }] : [];
    });
  }, [draft, uploads.rows]);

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
      isUploading={uploads.busy}
      uploads={uploads.rows}
      onRetry={(index) => uploads.retry(index, draft.version)}
      onDismiss={uploads.dismiss}
      isSaving={isSaving}
      isDeleting={isDeleting}
      onChange={(mediaIds) => onChange({ mediaIds, representativeMediaId: mediaIds[0] ?? null })}
      onDeletePhoto={(mediaId) => void handleDeletePhoto(mediaId)}
      onAddFiles={(files) => uploads.add(files, photos.length, draft.version)}
      onPrev={goPrev}
      onNext={(values) => void handleNext(values)}
    />
  );
}
