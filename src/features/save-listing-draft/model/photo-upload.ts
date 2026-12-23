import type { DraftMediaMutationDto, ListingDraft } from "@/domains/listing-draft";
import { ApiError } from "@/shared/api";

import { completePhoto, type PhotoTicket, preparePhoto, sendPhoto } from "../api/direct-photo.api";
import { MAX_LISTING_PHOTOS } from "./step-command.schema";

export const photoTypes = ["image/jpeg", "image/png", "image/webp"];

export function countError(current: number, selected: number) {
  return current + selected > MAX_LISTING_PHOTOS
    ? `최대 20장까지 등록할 수 있어요. (현재 ${current}장)`
    : undefined;
}

export function photoError(file: File) {
  const name = file.name.trim().normalize("NFC");
  if (/\.hei[cf]$/i.test(name) || /^image\/hei[cf]/i.test(file.type))
    return "HEIC 사진은 지원하지 않아요. 아이폰 설정 > 카메라 > 포맷 > 높은 호환성";
  if (!photoTypes.includes(file.type)) return "JPEG, PNG, WebP 형식의 사진만 업로드할 수 있어요.";
  if (!file.size || file.size > 10 * 1024 * 1024)
    return "사진 한 장의 용량은 1바이트 이상 10MiB 이하여야 해요.";
  if (
    !name ||
    name === "." ||
    name === ".." ||
    new TextEncoder().encode(name).length > 255 ||
    /[\/\\\p{Cc}\p{Cf}\p{Cs}\u2028\u2029\ufffd]/u.test(name)
  )
    return "파일명을 짧게 바꾸고 특수 문자를 확인해 주세요.";
}

export interface UploadRow {
  id: number;
  name: string;
  status: "대기" | "업로드 중" | "확인 중" | "완료" | "실패";
  progress?: number;
  error?: string;
  mediaId?: string;
  retryable?: boolean;
}

// Tickets and file bodies stay in memory outside React state and the query cache.
export interface PhotoJob {
  file: File;
  ticket?: PhotoTicket;
  sent?: boolean;
  update: (row: Omit<UploadRow, "name" | "id">) => void;
}

interface Batch {
  draftId: string;
  version: number;
  jobs: PhotoJob[];
  signal: AbortSignal;
  refresh: () => Promise<ListingDraft>;
  apply: (result: DraftMediaMutationDto) => void;
}

export async function uploadBatch({ draftId, version, jobs, signal, refresh, apply }: Batch) {
  const finish = (job: PhotoJob, mediaId: string) => {
    job.update({ status: "완료", mediaId });
  };
  async function reconcile() {
    const latest = await refresh();
    version = latest.version;
    for (const job of jobs) {
      if (job.ticket && latest.photos.some((p) => p.id === job.ticket?.uploadId))
        finish(job, job.ticket.uploadId);
    }
    return latest;
  }
  async function fail(job: PhotoJob, error: unknown, message: string) {
    if (signal.aborted) return;
    job.update({
      status: "실패",
      retryable: true,
      error: error instanceof ApiError ? error.message : message,
    });
    await reconcile().catch(() => undefined);
  }

  // Only S3 requests overlap. Commit each group in selection order using the latest version.
  for (let start = 0; start < jobs.length; start += 3) {
    const transfers = [];
    for (const job of jobs.slice(start, start + 3)) {
      signal.throwIfAborted();
      try {
        job.update({ status: "업로드 중", progress: 0 });
        const ticket = job.ticket;
        if (ticket) {
          const latest = await reconcile();
          if (latest.photos.some((p) => p.id === ticket.uploadId)) continue;
          // The attachment lease lasts five minutes beyond the signed POST.
          if (Date.now() >= Date.parse(ticket.expiresAt) + (job.sent ? 300_000 : 0)) {
            job.ticket = undefined;
            job.sent = false;
          }
        }
        const prepared = job.ticket ?? (await preparePhoto(draftId, version, job.file, signal));
        job.ticket = prepared;
        const sent = job.sent
          ? Promise.resolve(true)
          : sendPhoto(
              prepared,
              job.file,
              (progress) => job.update({ status: "업로드 중", progress }),
              signal,
            ).then(
              () => true,
              () => false,
            );
        transfers.push({ job, prepared, sent });
      } catch (error) {
        await fail(job, error, "사진 업로드를 준비하지 못했어요.");
      }
    }
    for (const { job, prepared, sent } of transfers) {
      if (!(await sent)) {
        await fail(job, null, "사진 전송에 실패했어요. 연결을 확인해 주세요.");
        continue;
      }
      signal.throwIfAborted();
      job.sent = true;
      job.update({ status: "확인 중" });
      try {
        const result = await completePhoto(draftId, version, prepared.token, signal);
        version = result.version;
        apply(result);
        if (!result.media.some((p) => p.id === prepared.uploadId)) throw new Error();
        finish(job, prepared.uploadId);
      } catch (error) {
        await fail(job, error, "사진 저장을 확인하지 못했어요.");
      }
    }
  }
  await reconcile();
}
