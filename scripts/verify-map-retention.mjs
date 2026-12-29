// 응답 시점을 직접 제어해서 로딩 중 화면과 최종 화면을 각각 검증한다.
import assert from "node:assert/strict";
import { EventEmitter, once } from "node:events";
import { createRequire } from "node:module";
import { test } from "node:test";

import { installTestMap } from "./room-map-fixture.mjs";

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_CORE_PATH ?? "playwright-core",
);
const base = "http://127.0.0.1:3116";
const center = 126.978;
function room(id, offset) {
  return {
    id,
    latitude: 37.5665,
    longitude: center + offset,
    distanceMeters: 1,
    depositKrw: 30000000,
    monthlyRentKrw: 800000,
    roomStatus: "open",
    createdAt: "2026-01-01",
    media: [],
    matchesFilter: true,
  };
}
const west = room("west", -0.03);
const middle = room("middle", 0);
const east = room("east", 0.03);
const initial = [west, middle, east];
function respond(route, items) {
  return route.fulfill({
    json: { status: "OK", areaTotal: items.length, total: items.length, truncated: false, items },
  });
}

for (const width of [1440, 390]) {
  test(
    `지도 이동 중 겹치는 매물 유지 및 최신 응답 반영 (${width}px)`,
    { timeout: 30000 },
    async (t) => {
      const browser = await chromium.launch({ channel: "chrome" });
      t.after(() => browser.close());
      const page = await browser.newPage({ viewport: { width, height: 844 } });
      page.setDefaultTimeout(5000);
      await installTestMap(page);
      const requests = new EventEmitter();
      let first = true;
      await page.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== base) return route.abort();
        if (url.pathname !== "/api/bff/rooms/map") return route.continue();
        if (first) {
          first = false;
          return respond(route, initial);
        }
        requests.emit("map", route);
      });
      async function hold(action) {
        const next = once(requests, "map", { signal: AbortSignal.timeout(5000) });
        await action();
        const [route] = await next;
        await page
          .getByText("매물을 불러오고 있어요", { exact: true })
          .waitFor({ state: "attached" });
        return route;
      }
      const move = (offset) =>
        hold(() =>
          page.evaluate((lng) => {
            const map = window.testMap;
            map.setCenter(new window.kakao.maps.LatLng(37.5665, lng));
            map.idle();
          }, center + offset),
        );
      const pins = page.locator("[data-state] button[aria-pressed]");
      const cards = page.locator('#room-results [id^="room-card-"]');
      async function check(ids) {
        assert.deepEqual(
          await cards.evaluateAll((els) => els.map((el) => el.id)),
          ids.map((id) => "room-card-" + id),
        );
        assert.equal(await pins.count(), ids.length);
      }
      await page.goto(base + "/rooms/map");
      if (width === 390) await page.getByRole("button", { name: /목록 보기/ }).click();
      await page.locator("#room-card-middle").waitFor();
      await check(["west", "middle", "east"]);
      const pin = await pins.nth(1).elementHandle();
      const card = await page.locator("#room-card-middle").elementHandle();
      const a = await move(0.02);
      await page.locator("#room-card-west").waitFor({ state: "detached" });
      await check(["middle", "east"]);
      assert.equal(await page.getByText(/전체 매물 3개/).count(), 0);
      const b = await move(-0.02);
      await page.locator("#room-card-west").waitFor();
      await check(["west", "middle"]);
      const c = await move(0);
      await page.locator("#room-card-east").waitFor();
      await check(["west", "middle", "east"]);
      await pin.evaluate((el) => el.click());
      await respond(c, [middle, room("new", 0.015)]);
      await page.locator("#room-card-new").waitFor();
      await respond(b, [west]);
      await respond(a, [east]);
      await check(["middle", "new"]);
      assert.equal(await pin.getAttribute("aria-pressed"), "true");
      assert(await card.evaluate((el) => el.isConnected));
      const far = await move(1);
      await check([]);
      await respond(far, [room("far", 1)]);
      await page.locator("#room-card-far").waitFor();
      const filter = await hold(() =>
        page
          .getByText("즉시 입주 가능", { exact: true })
          .first()
          .evaluate((el) => el.click()),
      );
      await check([]);
      await respond(filter, []);
      await page.getByText("이 지역에는 매물이 없어요").waitFor({ state: "attached" });
    },
  );
}
