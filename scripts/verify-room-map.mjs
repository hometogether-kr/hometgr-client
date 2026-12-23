// 로컬 개발 서버와 기존 Playwright Core 설치를 사용한다. 실제 외부 지도와 매물 API는 호출하지 않는다.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_CORE_PATH ?? "playwright-core",
);
const base = "http://127.0.0.1:3116";

async function verifySearch(p) {
  const search = p.getByRole("combobox", { name: "장소 검색" });
  const dialog = p.getByRole("dialog", { name: "장소 검색 목록" });
  const calls = [];
  const held = Promise.withResolvers();
  const dismissed = Promise.withResolvers();
  const pattern = "**/api/bff/places/search?*";
  const handler = async (route) => {
    const word = new URL(route.request().url()).searchParams.get("keyword");
    calls.push(word);
    if (word === "광운대") await held.promise;
    if (word === "재개") await dismissed.promise;
    await route.fulfill({
      json: {
        partial: false,
        providerLimited: false,
        unavailableSources: [],
        items: [
          {
            type: "subway",
            name: word + "역",
            placeId: "station",
            lines: ["1호선"],
            regionName: "서울",
            latitude: 37.62,
            longitude: 127.07,
          },
        ],
      },
    });
  };
  await p.route(pattern, handler);
  try {
    await search.fill("취소");
    await search.press("Escape");
    await p.waitForTimeout(220);
    assert.equal(await dialog.count(), 0);
    await search.fill("외부");
    await p.locator("body").dispatchEvent("pointerdown");
    await p.waitForTimeout(220);
    assert.equal(await dialog.count(), 0);
    await search.fill("닫기");
    await dialog.getByRole("button", { name: "검색 목록 닫기" }).click();
    await p.waitForTimeout(220);
    await search.fill("포커스");
    await search.blur();
    await p.waitForTimeout(220);
    assert.deepEqual(calls, []);

    await search.focus();
    await search.dispatchEvent("compositionstart");
    await search.fill("광운대");
    await p.waitForTimeout(220);
    assert.deepEqual(calls, []);
    const sent = p.waitForRequest((r) => r.url().includes("/places/search?"));
    await search.dispatchEvent("compositionend");
    await sent;
    await search.press("Enter");
    await p.waitForTimeout(200);
    held.resolve();
    await dialog.getByRole("button", { name: /광운대역/ }).waitFor();
    await search.press("Enter");
    await search.fill("노");
    await search.press("Enter");
    await dialog.getByRole("button", { name: /노역/ }).waitFor();
    await p.waitForTimeout(220);
    assert.deepEqual(calls, ["광운대", "노"]);
    const pending = p.waitForRequest((r) => r.url().includes("/places/search?"));
    await search.fill("재개");
    const first = await pending;
    const cancelled = p.waitForEvent("requestfailed", (r) => r === first);
    await search.press("Escape");
    dismissed.resolve();
    await cancelled;
    assert.equal(await dialog.count(), 0);
    await search.click();
    await dialog.getByRole("button", { name: /재개역/ }).waitFor();
    assert.deepEqual(calls.slice(2), ["재개", "재개"]);
    await search.press("Escape");
  } finally {
    held.resolve();
    dismissed.resolve();
    await p.unroute(pattern, handler);
  }
}

test("지도 이동, 보완 검색, 핀 선택, 로딩 중 스크롤, 복원", async (t) => {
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
  let complete = true;
  const university = {
    type: "university",
    name: "서울과학기술대학교",
    aliases: ["서울과기대"],
    placeId: "campus-1",
    regionName: "서울",
    latitude: 37.63,
    longitude: 127.08,
  };
  const dialog = p.getByRole("dialog", { name: "장소 검색 목록" });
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
      assert.equal(url.search, "");
      return route.fulfill({
        json: {
          schemaVersion: 1,
          catalogVersion: "mock",
          validForMs: 60000,
          complete,
          items: [university],
        },
      });
    }
    if (url.pathname.endsWith("/places/search")) {
      queries++;
      const keyword = url.searchParams.get("keyword");
      if (keyword === "실패") return route.fulfill({ status: 503, json: {} });
      const station = keyword === "공릉";
      return route.fulfill({
        json: {
          partial: !station,
          providerLimited: false,
          unavailableSources: station ? [] : ["region"],
          items: station
            ? [
                {
                  type: "subway",
                  placeId: "test",
                  name: "공릉역 7호선",
                  regionName: "서울",
                  latitude: 37.62,
                  longitude: 127.07,
                  lines: ["7호선"],
                },
              ]
            : [
                {
                  type: "region",
                  name: "중구",
                  fullName: "서울특별시 중구",
                  regionCode: "name:서울특별시 중구",
                  boundsSource: "rooms",
                  center: { latitude: 37.62, longitude: 127.07 },
                  bounds: { north: 38, south: 37, east: 128, west: 126 },
                },
              ],
        },
      });
    }
    assert.fail(url.pathname);
  });
  await p.addInitScript(() => {
    class LatLng {
      constructor(x, y) {
        this.getLat = () => x;
        this.getLng = () => y;
      }
    }
    class Map {
      constructor(el, opt) {
        this.el = el;
        this.o = opt;
        window.testMap = this;
      }
      getCenter() {
        return this.o.center;
      }
      getLevel() {
        return this.o.level;
      }
      setCenter(v) {
        this.o.center = v;
      }
      setLevel(v) {
        this.o.level = v;
      }
      relayout() {}
      getBounds() {
        let x = this.getCenter().getLat(),
          y = this.getCenter().getLng();
        return {
          getSouthWest: () => new LatLng(x - 0.04, y - 0.04),
          getNorthEast: () => new LatLng(x + 0.04, y + 0.04),
        };
      }
    }
    class CustomOverlay {
      constructor({ content }) {
        this.c = content;
      }
      setMap(m) {
        if (!m) this.c.remove();
        else m.el.appendChild(this.c);
      }
      setZIndex() {}
    }
    window.kakao = {
      maps: {
        Map,
        Marker: class {},
        LatLng,
        load: (f) => f(),
        CustomOverlay,
        event: { addListener: (m, n, f) => (m.idle = f), removeListener: () => {} },
        services: {
          Status: { OK: "OK" },
          Geocoder: class {
            addressSearch(name, done) {
              window.geo = name;
              let [s, ...d] = name.split(" ");
              done(
                [
                  {
                    address_type: "REGION",
                    address_name: name,
                    address: {
                      region_1depth_name: s,
                      region_2depth_name: d.join(" "),
                      region_3depth_name: "",
                    },
                    x: "127.07",
                    y: "37.625",
                  },
                ],
                "OK",
              );
            }
          },
        },
      },
    };
  });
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
  await search.fill("서울과기대");
  await wait(200);
  assert.equal(await campus.count(), 0);
  await search.dispatchEvent("compositionend");
  await campus.waitFor();
  await search.press("Enter");
  await wait(220);
  assert.equal(maps.length, 1);
  assert.equal(queries, 0);
  assert.equal(catalogs, 1);
  await search.fill("   ");
  assert.equal(await campus.count(), 0);
  await wait(400);
  assert.equal(queries, 0);
  await verifySearch(p);
  assert.equal(maps.length, 1, "검색만으로 지도를 이동하지 않는다");
  for (const word of ["중", "중구"]) {
    await search.fill(word);
    await p.getByText("부산 중구", { exact: true }).waitFor();
  }
  assert.equal(districts, 1);
  assert.equal(await p.getByText("서울 중구", { exact: true }).count(), 0);
  await search.fill("실패");
  await p.getByText(/일시적으로/).waitFor();
  assert.equal(districts, 1);
  await search.fill("공릉");
  const badge = p.getByRole("dialog", { name: "장소 검색 목록" }).getByText("7", { exact: true });
  await badge.waitFor();
  const box = await badge.boundingBox();
  assert.equal(box?.width, 22);
  assert.equal(box.height, 22);
  await search.press("ArrowDown");
  await search.press("Enter");
  assert.equal(await search.inputValue(), "공릉역");
  await p.waitForFunction(() => window.testMap.getLevel() === 5);
  await wait(250);
  assert.equal(maps.length, 2);
  assert.equal(maps.at(-1).get("originLat"), "37.62");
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
  await verifySearch(p);
  assert.equal(new URL(p.url()).pathname, "/");
  assert.equal(catalogs, loaded);
  const beforeSuggestions = queries;
  await search.fill("서울과기대");
  await campus.waitFor();
  await wait(220);
  assert.equal(queries, beforeSuggestions);
  // 만료 전에는 재사용하고, 만료된 목록은 복귀 시 한 번만 갱신한다.
  const resume = () =>
    p.evaluate(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    });
  await resume();
  await wait(100);
  assert.equal(catalogs, loaded);
  complete = false;
  await p.clock.fastForward(61000);
  await campus.waitFor({ state: "hidden" });
  await resume();
  await campus.waitFor();
  assert.equal(catalogs, loaded + 1);
  await search.fill("서울과기");
  await campus.waitFor();
  await wait(250);
  assert.equal(queries, beforeSuggestions + 1, "부분 목록은 검색으로 보완");
  await campus.click();
  await p.waitForURL("**/rooms/map?*");
  await p.getByRole("button", { name: /목록 보기/ }).click();
  await cards.first().waitFor();
  assert.equal(maps.at(-1).get("originLat"), String(university.latitude));
  assert.equal(catalogs, loaded + 1, "홈 목록을 지도에서 재사용");
});
