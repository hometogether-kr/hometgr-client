import assert from "node:assert/strict";
import { test } from "node:test";

import {
  getLegalView,
  legalEffectiveDate,
  type LegalQuery,
  legalUrls,
  privacyRetentionUrl,
} from "./legal-view";

void test("기본 주소와 기존 개정안 링크는 2027년 1월 1일 시행본을 연다", () => {
  assert.equal(legalUrls.service, "/terms");
  assert.equal(legalUrls.privacy, "/privacy-policy");
  assert.deepEqual(legalEffectiveDate, { iso: "2027-01-01", text: "2027년 1월 1일" });
  assert.equal(privacyRetentionUrl, "/privacy-policy#article-4");
  for (const query of [{}, { utm_source: "kakao" }, { version: "draft" }]) {
    assert.equal(getLegalView("service", query), "service");
    assert.equal(getLegalView("privacy", query), "privacy");
  }
});

void test("이전 약관과 이전 방침은 기존 주소로 각각의 이전 시행본을 연다", () => {
  assert.equal(legalUrls.previousService, "/terms?version=previous");
  assert.equal(legalUrls.previousPrivacy, "/privacy-policy?version=previous");
  assert.equal(getLegalView("service", { version: "previous" }), "previousService");
  assert.equal(getLegalView("privacy", { version: "previous" }), "previousPrivacy");
});

void test("문서 링크는 해당 시행본 또는 구분된 동의문을 연다", () => {
  for (const [view, href] of Object.entries(legalUrls)) {
    const { pathname, searchParams } = new URL(href, "https://hometogether.kr");
    const area = pathname === "/terms" ? "service" : "privacy";
    assert.equal(getLegalView(area, Object.fromEntries(searchParams)), view);
  }
});

void test("다른 분류의 문서나 중복·충돌한 조건은 현행 문서로 돌아간다", () => {
  const invalid: LegalQuery[] = [
    { version: "other" },
    { tab: ["gender", "collection"] },
    { version: ["draft", "draft"] },
    { version: ["previous", "draft"] },
    { version: "previous", tab: "collection" },
    { version: "draft", tab: "gender" },
    { tab: "unknown" },
  ];
  for (const query of invalid) {
    assert.equal(getLegalView("service", query), "service");
    assert.equal(getLegalView("privacy", query), "privacy");
  }
  assert.equal(getLegalView("service", { tab: "gender" }), "service");
  assert.equal(getLegalView("privacy", { tab: "location" }), "privacy");
});
