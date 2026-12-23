"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  type DraftMediaMutationDto,
  type ListingDraft,
  listingDraftQueryKeys,
  toDraftPhoto,
  toScreenStep,
} from "@/domains/listing-draft";

import { deleteDraftPhoto, type DeleteDraftPhotoInput } from "../api/draft-command.api";
import { usePhotoUploads } from "./use-photo-uploads";
/**
 * 사진 변경 응답은 초안 전체가 아니라 version·미디어 목록만 담고 있어,
 * 기존 캐시에 덮어쓰는 방식으로 갱신합니다.
 */
function mergePhotoMutation(
  draft: ListingDraft | undefined,
  result: DraftMediaMutationDto,
): ListingDraft | undefined {
  if (!draft) return draft;

  return {
    ...draft,
    version: result.version,
    nextStep: result.nextStep === null ? null : toScreenStep(result.nextStep),
    completedSteps: result.completedSteps.map(toScreenStep),
    lastSavedAt: new Date(result.lastSavedAt),
    photos: [...result.media].sort((a, b) => a.displayOrder - b.displayOrder).map(toDraftPhoto),
  };
}

export function useDraftPhotos(draftId: string) {
  const queryClient = useQueryClient();
  const detailKey = listingDraftQueryKeys.detail(draftId);

  const applyResult = (result: DraftMediaMutationDto) => {
    queryClient.setQueryData<ListingDraft>(detailKey, (draft) => mergePhotoMutation(draft, result));
    void queryClient.invalidateQueries({ queryKey: listingDraftQueryKeys.lists() });
  };

  const uploads = usePhotoUploads(draftId, applyResult);
  const remove = useMutation({
    mutationFn: (input: Omit<DeleteDraftPhotoInput, "draftId">) =>
      deleteDraftPhoto({ draftId, ...input }),
    onSuccess: applyResult,
    // 응답 유실이나 버전 충돌이면 서버의 실제 사진 상태를 다시 확인합니다.
    onError: () => queryClient.invalidateQueries({ queryKey: detailKey }),
  });

  return {
    uploads,
    deletePhoto: remove.mutateAsync,
    isDeleting: remove.isPending,
    deleteError: remove.error,
  };
}
