// 로컬 Next BFF와 연결한 추천 API를 사용한다. 다른 화면 데이터는 격리한다.
import assert from "node:assert/strict";
import { createRequire } from "node:module";

import { installTestMap } from "./room-map-fixture.mjs";
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_CORE_PATH ?? "playwright-core",
);
const base = "http://127.0.0.1:3116";
const terms = [
  ["광운대", "광운대학교"],
  ["공릉", "공릉역"],
  ["노원역", "노원역"],
  ["서울과학", "서울과학기술대학교"],
  ["홍대입구", "홍대입구역"],
  ["광운대역", "광운대역"],
];
function stats(values) {
  const s = [...values].sort((a, b) => a - b);
  const at = (q) => s[Math.ceil(s.length * q) - 1];
  return {
    n: s.length,
    avg: s.reduce((a, b) => a + b, 0) / s.length,
    p50: at(0.5),
    p95: at(0.95),
    max: at(1),
  };
}
const browser = await chromium.launch({ channel: "chrome" });
try {
  const api = [];
  for (let i = 0; i < 30; i++) {
    const start = performance.now();
    const response = await fetch(base + "/api/bff/places/suggestions");
    assert.equal(response.status, 200);
    const data = await response.json();
    api.push(performance.now() - start);
    if (!i)
      console.log(
        data.catalogVersion,
        data.items.length,
        data.items.filter((x) => x.type === "region").map((x) => x.fullName),
      );
    assert.ok(data.items.every((item) => !("aliases" in item)));
  }
  console.log("BFF", stats(api));
  for (const [path, width, delay] of [
    ["/", 1440, 0],
    ["/", 390, 0],
    ["/rooms/map", 1440, 0],
    ["/rooms/map", 390, 0],
    ["/", 1440, 300],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height: 900 },
      isMobile: width === 390,
      hasTouch: width === 390,
    });
    if (path !== "/") await installTestMap(p);
    const unexpected = [];
    let lists = 0;
    await p.route("**/*", async (route) => {
      const u = new URL(route.request().url());
      if (u.pathname.endsWith("/places/search") || u.host === "dapi.kakao.com")
        unexpected.push(u.pathname);
      if (u.origin !== base) return route.abort();
      if (u.pathname.endsWith("/places/suggestions")) {
        lists++;
        if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
        return route.continue();
      }
      if (u.pathname === "/api/bff/rooms/map")
        return route.fulfill({
          json: { status: "OK", items: [], areaTotal: 0, total: 0, truncated: false },
        });
      if (u.pathname.startsWith("/api/"))
        return route.fulfill({ json: { items: [], page: 1, total: 0, limit: 8, totalPages: 0 } });
      return route.continue();
    });
    const ready = () => p.waitForResponse((r) => r.url().endsWith("/places/suggestions") && r.ok());
    const input = p.getByRole("combobox", { name: "장소 검색" });
    const measure = async (el, pairs) => {
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
      const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
      const samples = [];
      for (let i = 0; i < pairs.length; i++) {
        const [term, expected] = pairs[i % pairs.length];
        set.call(el, term);
        const start = performance.now();
        el.dispatchEvent(
          new InputEvent("input", { bubbles: true, inputType: "insertText", data: term }),
        );
        for (;;) {
          await frame();
          const item = Array.from(
            document.querySelectorAll('[role="dialog"] section button:enabled'),
          ).find((b) => b.getAttribute("aria-label")?.split(",")[0] === expected);
          const rect = item?.getBoundingClientRect();
          if (
            rect?.height &&
            rect.top >= 0 &&
            rect.bottom <= innerHeight &&
            item.contains(
              document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2),
            )
          )
            break;
          if (performance.now() - start > 2000)
            throw Error(term + " " + document.querySelector('[role="dialog"]')?.innerText);
        }
        await frame();
        samples.push(performance.now() - start);
      }
      return samples;
    };
    if (delay) {
      const cold = [];
      for (let n = 0; n < 5; n++) {
        const initial = lists;
        await Promise.all([
          p.waitForRequest((r) => r.url().endsWith("/places/suggestions")),
          p.goto(base + path, { waitUntil: "domcontentloaded" }),
        ]);
        await input.focus();
        const [time] = await input.evaluate(measure, [terms[0]]);
        cold.push(time);
        assert.equal(lists, initial + 1);
      }
      assert.deepEqual(unexpected, []);
      console.log("cold +300ms", stats(cold), cold);
      await p.close();
      continue;
    }
    await Promise.all([ready(), p.goto(base + path)]);
    await Promise.all([ready(), input.click()]);
    await p.waitForTimeout(150);
    const before = lists;
    const samples = await input.evaluate(
      measure,
      Array.from({ length: 60 }, (_, i) => terms[i % terms.length]),
    );

    for (const word of ["서울과기대", "미수록장소"]) {
      await input.fill(word);
      await p.getByText(/검색 결과가 없어요/).waitFor({ timeout: 3000 });
    }
    await p.waitForTimeout(300);
    assert.deepEqual(unexpected, []);
    assert.equal(lists, before);
    console.log(
      path,
      width,
      stats(samples),
      { lists, extra: lists - before, unexpected },
      JSON.stringify(samples),
    );
    await p.close();
  }
} finally {
  await browser.close();
}
