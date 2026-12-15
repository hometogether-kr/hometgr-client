import { z } from "zod";

import { draftMediaMutationSchema } from "@/domains/listing-draft";
import { apiRequest } from "@/shared/api";

const ticketSchema = z.object({
  uploadId: z.uuid(),
  token: z.string().min(1),
  url: z.url({ protocol: /^https$/, hostname: /\.amazonaws\.com$/i }),
  fields: z.record(z.string(), z.string()),
  expiresAt: z.iso.datetime({ offset: true }),
});
export type PhotoTicket = z.infer<typeof ticketSchema>;

export function preparePhoto(
  draftId: string,
  expectedVersion: number,
  file: File,
  signal: AbortSignal,
) {
  return apiRequest({
    method: "POST",
    path: `/host/rooms/drafts/${draftId}/media/direct`,
    body: {
      expectedVersion,
      filename: file.name.trim().normalize("NFC"),
      mimeType: file.type,
      byteSize: file.size,
    },
    schema: ticketSchema,
    signal,
  });
}

export function completePhoto(
  draftId: string,
  expectedVersion: number,
  token: string,
  signal: AbortSignal,
) {
  return apiRequest({
    method: "POST",
    path: `/host/rooms/drafts/${draftId}/media/direct/complete`,
    body: { expectedVersion, token },
    schema: draftMediaMutationSchema,
    signal,
  });
}

// Browser supplies the multipart boundary. Only the signed fields and file go to S3.
export function sendPhoto(
  ticket: PhotoTicket,
  file: File,
  progress: (fraction: number) => void,
  signal: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();
    const data = new FormData();
    for (const [name, value] of Object.entries(ticket.fields)) data.append(name, value);
    data.append("file", file);
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    const fail = () => reject(new Error("사진 전송에 실패했어요."));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total) progress(e.loaded / e.total);
    };
    xhr.open("POST", ticket.url);
    xhr.timeout = 300_000;
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : fail());
    xhr.onerror = xhr.ontimeout = xhr.onabort = fail;
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    signal.addEventListener("abort", abort, { once: true });
    xhr.send(data);
  });
}
