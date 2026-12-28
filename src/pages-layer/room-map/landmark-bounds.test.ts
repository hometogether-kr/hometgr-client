import assert from "node:assert/strict";
import { test } from "node:test";

import { landmarkBounds } from "./landmark-bounds";

void test("노원역 기준 동서남북 2km를 모두 포함한다", () => {
  const center = { latitude: 37.656389, longitude: 127.063333 };
  const bounds = landmarkBounds(center);
  assert.ok(bounds);
  assert.ok(bounds.west < 127.0407 && bounds.east > 127.08599);
  assert.ok(bounds.south < 37.63841 && bounds.north > 37.67437);
  assert.equal(landmarkBounds({ latitude: 90, longitude: 0 }), undefined);
  assert.equal(landmarkBounds({ latitude: 0, longitude: 180 }), undefined);
});
