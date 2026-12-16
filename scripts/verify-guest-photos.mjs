import assert from "node:assert/strict";
import test from "node:test";

import { livingRoomCover, orderDetailPhotos } from "../src/domains/room/model/verified-photos.ts";

const roomId = "56329a43-33e9-468e-96db-bf0a9e41e72e";
const other = "c854d4ba-e2d8-4569-b7a3-bccce1b4127e";
const [bed, living, kitchen, bath, extra] = [
  "13a75ef9-3b5a-43fa-9bbc-429842122210",
  "ec32a8b6-c5ab-407c-a932-b6f0f407540d",
  "8c599ffd-4af2-46a2-b3aa-06e25ff1b56c",
  "30746a46-cec9-44e3-a89c-d83c51996cb9",
  "92153fff-b175-4467-b8e0-2a1c11439e00",
].map((id, index) => ({ id, readUrl: "photo-" + index, isRepresentative: index === 0 }));
test("거실 ID와 매물이 모두 일치할 때만 현재 URL 사용", () => {
  assert.equal(livingRoomCover(roomId, [bed, bath, living]), living.readUrl);
  assert.equal(livingRoomCover(roomId, [{ ...living, readUrl: "updated" }, bed]), "updated");
  for (const id of [other, "unverified"]) assert.equal(livingRoomCover(id, [living, bed]), null);
  for (const media of [[], [bed, kitchen], [extra]])
    assert.equal(livingRoomCover(roomId, media), null);
});
test("권한별 상세 원본 보존 및 개인방 우선", () => {
  const photos = Object.freeze([extra, bath, living, kitchen, bed]);
  assert.deepEqual(orderDetailPhotos(roomId, photos), [bed, living, kitchen, bath, extra]);
  assert.deepEqual(orderDetailPhotos(roomId, [living]), [living]);
  assert.deepEqual(orderDetailPhotos("unknown", photos), photos);
});
