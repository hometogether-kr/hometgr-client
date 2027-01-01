// 로컬 웹을 3116 포트에서 실행한다. 회원 조회와 카카오 로그인 요청은 브라우저에서 가로챈다.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_CORE_PATH ?? "playwright-core",
);
const base = "http://127.0.0.1:3116";

async function openPage(t, path) {
  const browser = await chromium.launch({ channel: "chrome", chromiumSandbox: true });
  t.after(() => browser.close());
  const page = await browser.newPage({
    userAgent: "Mobile Safari KAKAOTALK 25.1.0",
    viewport: { width: 390, height: 844 },
  });
  page.setDefaultTimeout(5000);
  await page.context().addCookies([{ url: base, name: "ht_refresh_token", value: "mock" }]);
  const session = Promise.withResolvers();
  const logins = [];
  await page.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== base) return route.abort();
    if (url.pathname === "/api/auth/session-identity") return route.fulfill(await session.promise);
    if (url.pathname === "/auth/kakao") {
      logins.push([request.method(), request.postDataJSON()]);
      return route.fulfill({ status: 204 });
    }
    if (url.pathname === "/api/bff/rooms")
      return route.fulfill({ json: { items: [], page: 1, total: 0, limit: 8, totalPages: 0 } });
    if (url.pathname === "/api/bff/rooms/districts") return route.fulfill({ json: { items: [] } });
    if (url.pathname === "/api/bff/places/suggestions")
      return route.fulfill({ json: { schemaVersion: 1, catalogVersion: "mock", items: [] } });
    if (url.pathname.startsWith("/api/")) return route.abort();
    return route.continue();
  });
  await page.clock.install({ time: new Date("2026-12-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-12-01T00:01:00Z"));
  const checking = page.waitForRequest("**/api/auth/session-identity");
  await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 45000 });
  await checking;
  return { page, session, logins, spinner: page.getByRole("status", { name: "로그인 중" }) };
}

for (const path of ["/", "/intro/host"]) {
  test(`회원 조회 중에도 홈을 표시하고 응답 후 필수 동의를 안내한다 (${path})`, async (t) => {
    const { page, session, logins, spinner } = await openPage(t, path);
    await page.clock.fastForward(1500);
    assert.ok(await page.locator("main h1").isVisible());
    assert.equal(await spinner.count(), 0);
    session.resolve({
      json: {
        id: "00000000-0000-4000-8000-000000000001",
        role: "student",
        name: null,
        onboardingRequired: false,
        kakaoSync: { required: true, missing: [] },
      },
    });
    await page.clock.resume();
    await page.getByRole("button", { name: "필수 동의 진행하기" }).waitFor();
    assert.deepEqual(logins, []);
  });
}

test("회원 화면은 1초 후에만 아이콘을 표시하고 세션 만료 시 자동 로그인을 한 번 시도한다", async (t) => {
  const { page, session, logins, spinner } = await openPage(t, "/mypage");
  await page.clock.fastForward(999);
  assert.equal(await spinner.count(), 0);
  assert.equal(await page.locator("body").innerText(), "");
  await page.clock.fastForward(1);
  await spinner.waitFor();
  assert.deepEqual(logins, []);
  const submitted = page.waitForResponse("**/auth/kakao");
  session.resolve({ status: 401 });
  await page.clock.resume();
  await submitted;
  assert.ok(await spinner.isVisible());
  assert.equal(await page.locator("body").innerText(), "");
  assert.deepEqual(logins, [["POST", { action: "auto", returnTo: "/mypage" }]]);
});
