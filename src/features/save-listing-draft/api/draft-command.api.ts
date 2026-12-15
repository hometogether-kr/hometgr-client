import {
  draftDetailSchema,
  type DraftMediaMutationDto,
  draftMediaMutationSchema,
  type ListingDraft,
  type RoomSubmissionDto,
  roomSubmissionSchema,
  toListingDraft,
} from "@/domains/listing-draft";
import { ApiError, apiRequest } from "@/shared/api";

import { type SaveStepCommand, STEP_DATA_SCHEMA } from "../model/step-command.schema";

const DRAFTS_PATH = "/host/rooms/drafts";

export async function createListingDraft(): Promise<ListingDraft> {
  const dto = await apiRequest({
    method: "POST",
    path: DRAFTS_PATH,
    body: {},
    schema: draftDetailSchema,
  });

  return toListingDraft(dto);
}

/**
 * 단계 저장
 *
 * 보내기 전에 스키마로 한 번 걸러, 조건부 필드 규칙을 어긴 요청이 서버까지 가서
 * 400으로 돌아오는 대신 어느 필드가 문제인지 바로 알 수 있게 합니다.
 */
export async function saveListingDraftStep(
  draftId: string,
  command: SaveStepCommand,
): Promise<ListingDraft> {
  const schema = STEP_DATA_SCHEMA[command.step];
  const parsed = schema.safeParse(command.data);

  if (!parsed.success) {
    throw new ApiError("입력값을 다시 확인해주세요.", {
      status: 0,
      kind: "validation",
      details: parsed.error.issues.map((issue) => issue.message),
      cause: parsed.error,
    });
  }

  const dto = await apiRequest({
    method: "PUT",
    path: `${DRAFTS_PATH}/${draftId}`,
    body: { step: command.step, expectedVersion: command.expectedVersion, data: parsed.data },
    schema: draftDetailSchema,
  });

  return toListingDraft(dto);
}

export async function submitListingDraft(
  draftId: string,
  expectedVersion: number,
): Promise<RoomSubmissionDto> {
  return apiRequest({
    method: "POST",
    path: `${DRAFTS_PATH}/${draftId}/submit`,
    body: { expectedVersion },
    schema: roomSubmissionSchema,
  });
}

export interface DeleteDraftPhotoInput {
  draftId: string;
  mediaId: string;
  expectedVersion: number;
}

export async function deleteDraftPhoto({
  draftId,
  mediaId,
  expectedVersion,
}: DeleteDraftPhotoInput): Promise<DraftMediaMutationDto> {
  return apiRequest({
    method: "DELETE",
    path: `${DRAFTS_PATH}/${draftId}/media/${mediaId}`,
    body: { expectedVersion },
    schema: draftMediaMutationSchema,
  });
}
