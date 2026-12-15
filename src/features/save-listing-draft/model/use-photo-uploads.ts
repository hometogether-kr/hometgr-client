"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import {
  type DraftMediaMutationDto,
  fetchListingDraft,
  listingDraftQueryKeys,
} from "@/domains/listing-draft";
import { useToast } from "@/shared/ui/toast";

import { countError, photoError, type PhotoJob, uploadBatch, type UploadRow } from "./photo-upload";

function useUploadGuard(busy: boolean) {
  useEffect(() => {
    if (!busy) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    const link = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("a[href]") &&
        !event.metaKey &&
        !event.ctrlKey &&
        !window.confirm("사진을 올리는 중이에요. 페이지를 나가면 남은 업로드가 중단돼요. 나갈까요?")
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", link, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", link, true);
    };
  }, [busy]);
}

export function usePhotoUploads(draftId: string, apply: (result: DraftMediaMutationDto) => void) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [rows, setRows] = useState<UploadRow[]>([]);
  const [busy, setBusy] = useState(false);
  const active = useRef<AbortController | null>(null);
  const nextId = useRef(0);
  const jobs = useRef(new Map<number, PhotoJob>());
  const detailKey = listingDraftQueryKeys.detail(draftId);
  useUploadGuard(busy);
  useEffect(() => () => active.current?.abort(), []);

  async function run(batch: PhotoJob[], version: number) {
    if (active.current || !batch.length) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    const { signal } = controller;
    async function refresh() {
      await queryClient.cancelQueries({ queryKey: detailKey });
      const draft = await fetchListingDraft(draftId, signal);
      queryClient.setQueryData(detailKey, draft);
      return draft;
    }
    try {
      await queryClient.cancelQueries({ queryKey: detailKey });
      await uploadBatch({ draftId, version, jobs: batch, signal, refresh, apply });
    } catch {
      if (!signal.aborted)
        showToast("최신 사진 목록을 불러오지 못했어요. 연결을 확인해 주세요.", {
          variant: "error",
        });
    } finally {
      active.current = null;
      if (!signal.aborted) {
        setBusy(false);
        void queryClient.invalidateQueries({ queryKey: listingDraftQueryKeys.lists() });
      }
    }
  }

  const failed = rows.some((row) => row.status === "실패");

  function add(files: File[], current: number, version: number) {
    if (active.current || failed) return;
    const message = countError(current, files.length);
    if (message) {
      showToast(message, { variant: "error" });
      return;
    }
    const initial = files.map((file): UploadRow => {
      const error = photoError(file);
      const name = file.name || "사진";
      const id = nextId.current++;
      if (error) return { id, name, status: "실패", error };

      jobs.current.set(id, {
        file,
        update: (state) => {
          if (state.status === "완료") jobs.current.delete(id);
          setRows((previous) =>
            previous.map((row) => (row.id === id ? { id, name, ...state } : row)),
          );
        },
      });
      return { id, name, status: "대기" };
    });
    setRows([...rows, ...initial]);
    void run([...jobs.current.values()], version);
  }

  function retry(index: number, version: number) {
    const job = jobs.current.get(index);
    if (job) void run([job], version);
  }

  function dismiss(index: number) {
    if (active.current) return;
    jobs.current.delete(index);
    setRows((previous) => previous.filter((row) => row.id !== index));
  }
  return { rows, busy, add, retry, dismiss };
}
