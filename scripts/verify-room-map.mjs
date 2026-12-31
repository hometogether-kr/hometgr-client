// 로컬 개발 서버와 기존 Playwright Core 설치를 사용한다. 실제 외부 지도와 매물 API는 호출하지 않는다.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

import { installTestMap } from "./room-map-fixture.mjs";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_CORE_PATH ?? "playwright-core",
);
const base = "http://127.0.0.1:3116";

test("지도 이동, 자체 목록 검색, 핀 선택, 로딩 중 스크롤, 복원", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await p.clock.install({ time: new Date("2026-12-23T23:50:00+09:00") });
  p.setDefaultTimeout(10000);
  await p.route("**/*", (route) =>
    new URL(route.request().url()).origin === base ? route.continue() : route.abort(),
  );
  const maps = [];
  let catalogs = 0;
  let pendingRefresh;
  let available = true,
    offline = false;
  const university = {
    type: "university",
    name: "서울과학기술대학교",
    placeId: "campus-1",
    regionName: "서울",
    latitude: 37.63,
    longitude: 127.08,
  };
  const dialog = p.getByRole("dialog", { name: "장소 검색 목록" });
  const keywordButton = dialog.getByRole("button", { name: /검색하기$/ });
  const campus = dialog.getByRole("button", { name: university.name, exact: true });
  let districts = 0,
    queries = 0,
    slow = false;
  const items = Array.from({ length: 21 }, (_, i) => ({
    id: "fixture-" + i,
    latitude: 37.62 + i / 10000,
    longitude: 127.07,
    distanceMeters: i,
    depositKrw: 30000000,
    monthlyRentKrw: 800000,
    roomStatus: "open",
    createdAt: "2026-01-01",
    media: [],
    matchesFilter: true,
  }));
  await p.route("**/api/bff/**", async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/rooms/map")) {
      maps.push(url.searchParams);
      if (slow) await new Promise((resolve) => setTimeout(resolve, 750));
      const filtered = url.searchParams.has("immediateOnly");
      return route.fulfill({
        json: {
          status: "OK",
          areaTotal: items.length,
          total: filtered ? 0 : items.length,
          truncated: false,
          items: items.map((item) => ({ ...item, matchesFilter: !filtered })),
        },
      });
    }
    if (url.pathname.endsWith("/districts")) {
      districts++;
      return route.fulfill({
        json: {
          items: [
            { sido: "서울", sigungu: "중구", label: "서울 중구" },
            { sido: "부산", sigungu: "중구", label: "부산 중구" },
          ],
        },
      });
    }
    if (url.pathname.endsWith("/places/suggestions")) {
      catalogs++;
      if (pendingRefresh) await pendingRefresh;
      if (offline) return route.fulfill({ status: 503, json: {} });
      assert.equal(url.search, "");
      return route.fulfill({
        json: {
          schemaVersion: 1,
          catalogVersion: "mock",
          items: [
            ...(available ? [university] : []),
            {
              type: "region",
              name: "노원구",
              fullName: "서울특별시 노원구",
              regionCode: "11350",
              center: { latitude: 37.63, longitude: 127.07 },
              boundsSource: "rooms",
              bounds: { north: 37.65, south: 37.61, east: 127.09, west: 127.05 },
            },
            {
              type: "subway",
              name: "노원역",
              regionName: "서울 노원구",
              placeId: "nowon",
              latitude: 37.656389,
              longitude: 127.063333,
              lines: ["4호선", "7호선"],
            },
            {
              type: "subway",
              placeId: "test",
              name: "공릉역",
              regionName: "서울",
              latitude: 37.62,
              longitude: 127.07,
              lines: ["7호선"],
            },
          ],
        },
      });
    }
    if (url.pathname.endsWith("/places/search")) {
      queries++;
      return route.abort();
    }
    assert.fail(url.pathname);
  });
  await installTestMap(p);
  const search = p.getByRole("combobox");
  const list = p.locator("#room-results");
  const cards = list.locator('a[href*="returnTo"]');
  const pins = p.locator("[data-state] button[aria-pressed]");
  const wait = (ms) => p.waitForTimeout(ms);
  await p.goto(base + "/rooms/map", { timeout: 45000 });
  await search.waitFor();
  await cards.first().waitFor();

  assert.equal(maps.length, 1);
  assert.equal(await cards.first().evaluate((el) => el.getBoundingClientRect().width), 281);
  assert.equal(catalogs, 1, "지도 마운트 후 준비");
  await search.click();
  assert.equal(await campus.count(), 0);
  await search.dispatchEvent("compositionstart");
  await search.fill("서울과학");
  await campus.waitFor();
  await search.dispatchEvent("compositionend");
  await search.press("Enter");
  await wait(220);
  assert.equal(await keywordButton.count(), 0, "지도에서 입력어 검색 버튼을 표시하지 않음");
  assert.equal(maps.length, 1);
  assert.equal(catalogs, 2);
  for (const word of ["서울과기대", "미등록장소"]) {
    await search.fill(word);
    await dialog.getByText(/검색 결과가 없어요/).waitFor();
    assert.equal(await campus.count(), 0);
  }
  await search.fill("   ");
  await wait(200);
  assert.equal(queries, 0);
  assert.equal(districts, 0);
  assert.equal(maps.length, 1);
  await search.fill("공릉");
  const badge = p.getByRole("dialog", { name: "장소 검색 목록" }).getByText("7", { exact: true });
  await badge.waitFor();
  const box = await badge.boundingBox();
  assert.equal(box?.width, 22);
  assert.equal(box.height, 22);
  await search.press("ArrowDown");
  await search.press("Enter");
  assert.equal(await search.inputValue(), "공릉역");
  await p.waitForFunction(() => window.testMap.fit !== undefined);
  await wait(250);
  assert.equal(maps.length, 2);
  assert.equal(maps.at(-1).get("originLat"), "37.62");
  assert.ok(Number(maps.at(-1).get("west")) < 127.048);
  await p.getByText("즉시 입주 가능", { exact: true }).first().click();
  await p.getByText("조건에 맞는 집을 찾지 못했어요").waitFor();
  assert.equal(maps.length, 3);
  assert(!maps.at(-1).has("originLat"));
  await pins.last().focus();
  await pins.last().press("Enter");
  await p.waitForFunction(() => document.querySelector("#room-results").scrollTop > 100);
  await list
    .getByRole("button", { name: /위치 선택 해제/ })
    .first()
    .click();
  assert.equal(maps.length, 3);
  await list.evaluate((el) => (el.scrollTop = 0));
  slow = true;
  await p.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.getByText("매물을 불러오고 있어요").waitFor();
  await pins.last().evaluate((el) => el.click());
  await p.waitForFunction(() => document.querySelector("#room-results").scrollTop > 100);
  assert.equal(maps.length, 4);
  slow = false;
  await p.evaluate(() => {
    const m = window.testMap;
    m.setCenter(new window.kakao.maps.LatLng(37.63, 127.08));
    m.idle();
    m.idle();
  });
  await wait(350);
  assert.equal(maps.length, 5);
  assert(!maps.at(-1).has("originLat"));
  await p.setViewportSize({ width: 375, height: 812 });
  await wait(300);
  const before = maps.length;
  await pins.nth(12).evaluate((el) => el.click());
  await p.waitForFunction(() => document.querySelector("#room-results").scrollTop > 100);
  assert.equal(maps.length, before);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 375);
  assert.equal(await p.evaluate(() => document.documentElement.scrollHeight), 812);
  // 실제 상세 서버로 이동하지 않고 복귀 직전의 세션을 재현한다.
  await p.evaluate(() => {
    const id = new URL(location.href).searchParams.get("view");
    sessionStorage.setItem(
      "ht.map.v1." + id,
      JSON.stringify({
        savedAt: Date.now(),
        center: { latitude: 37.63, longitude: 127.08 },
        level: 5,
        place: "공릉역",
        keyword: "공릉",
        filters: { immediateOnly: true },
        selection: { pinKey: "37.62,127.07", roomIds: ["fixture-0"], focusedRoomId: "fixture-0" },
        scroll: 456,
        expanded: true,
        scrollRequest: 8,
      }),
    );
  });
  await p.reload();
  await cards.first().waitFor();
  await wait(120);
  assert.equal(await list.evaluate((el) => el.scrollTop), 456);
  assert.equal(await pins.first().getAttribute("aria-pressed"), "true");
  assert.equal(await search.inputValue(), "공릉");
  assert.equal(maps.length, before + 1);
  assert.equal(maps.at(-1).get("immediateOnly"), "true");
  assert(!maps.at(-1).has("originLat"));
  await pins.nth(7).evaluate((el) => el.click());
  await p.waitForFunction(() => document.querySelector("#room-results").scrollTop > 456);
  assert.equal(maps.length, before + 1);

  await p.route("**/api/bff/rooms?*", (route) =>
    route.fulfill({ json: { items: [], page: 1, total: 0, limit: 8, totalPages: 0 } }),
  );
  const homeSuggestions = p.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api/bff/places/suggestions",
  );
  const rooms = p.waitForResponse((r) => new URL(r.url()).pathname === "/api/bff/rooms");
  await p.goto(base + "/", { timeout: 45000 });
  await Promise.all([rooms, homeSuggestions]);
  const loaded = catalogs;
  const homeDistricts = districts;
  await search.click();
  await search.fill("서울과학");
  await campus.waitFor();
  await wait(150);
  assert.equal(await keywordButton.count(), 0, "홈에서 입력어 검색 버튼을 표시하지 않음");
  assert.equal(catalogs, loaded + 1);
  await search.press("Escape");
  available = false;
  let release;
  pendingRefresh = new Promise((resolve) => {
    release = resolve;
  });
  await search.fill("서울과학기");
  await campus.waitFor();
  release();
  pendingRefresh = undefined;
  await dialog.getByText(/검색 결과가 없어요/).waitFor();
  assert.equal(catalogs, loaded + 2);
  assert.equal(await campus.count(), 0);
  await search.press("Escape");
  available = true;
  await search.press("Enter");
  await campus.waitFor();
  assert.equal(catalogs, loaded + 3);
  await search.press("Escape");
  offline = true;
  await search.click();
  await dialog.getByText(/불러오지 못했어요/).waitFor();
  offline = false;
  await dialog.getByRole("button", { name: "다시 시도" }).click();
  await campus.waitFor();
  const refreshed = catalogs;
  await p.evaluate(() =>
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await wait(250);
  assert.equal(catalogs, refreshed + 1);
  await campus.click();
  await p.waitForURL("**/rooms/map?*");
  await p.getByRole("button", { name: /목록 보기/ }).click();
  await cards.first().waitFor();
  assert.equal(maps.at(-1).get("originLat"), String(university.latitude));
  assert.equal(queries, 0);
  assert.equal(districts, homeDistricts);
  assert.ok(Number(maps.at(-1).get("west")) < 127.058);

  const previous = maps.length;
  await search.click();
  await search.fill("노원역");
  await Promise.all([
    p.waitForResponse((r) => r.url().includes("originLat=37.656389")),
    dialog.getByRole("button", { name: "노원역, 4호선, 7호선" }).click(),
  ]);
  assert.ok(Number(maps.at(-1).get("west")) < 127.041);
  assert.ok(Number(maps.at(-1).get("south")) < 37.639);
  await search.click();
  await search.fill("노원구");
  await dialog.getByRole("button", { name: "서울특별시 노원구" }).click();
  await p.waitForFunction(() => window.testMap?.fit?.getNorthEast().getLat() === 37.65);
  await wait(150);
  assert.equal(maps.length, previous + 2);
  assert.equal(maps.at(-1).has("originLat"), false);
  assert.equal(await p.evaluate(() => window.geo), undefined);
  assert.equal(queries, 0);
  await p.goto(base + "/");
  await search.click();
  await dialog.getByRole("button", { name: "노원역 삭제" }).click();
  assert.equal(await dialog.getByRole("button", { name: "노원역 삭제" }).count(), 0);
  await dialog.getByRole("button", { name: "최근 검색 전체 지우기" }).click();
  await dialog.getByText("최근 검색 없음").waitFor();
  await search.fill("노원구");
  await dialog.locator("section").getByRole("button", { name: "서울특별시 노원구" }).click();
  await p.waitForURL("**/rooms/map?*");
  await p.waitForFunction(() => window.testMap?.fit?.getNorthEast().getLat() === 37.65);
  assert.equal(await p.evaluate(() => window.geo), undefined);
  assert.equal(queries, 0);
});
