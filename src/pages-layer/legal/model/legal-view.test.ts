import assert from "node:assert/strict";
import { test } from "node:test";

import { getLegalView, type LegalQuery, legalUrls, privacyRetentionUrl } from "./legal-view";

void test("기본 주소와 기존 개정안 링크는 모두 개정안을 연다", () => {
  assert.equal(legalUrls.serviceDraft, "/terms");
  assert.equal(legalUrls.privacyDraft, "/privacy-policy");
  assert.equal(privacyRetentionUrl, "/privacy-policy#article-4");
  for (const query of [{}, { utm_source: "kakao" }, { version: "draft" }]) {
    assert.equal(getLegalView("service", query), "serviceDraft");
    assert.equal(getLegalView("privacy", query), "privacyDraft");
  }
});

void test("이전 약관 보기는 문서별 기존 시행본을 연다", () => {
  assert.equal(getLegalView("service", { version: "previous" }), "service");
  assert.equal(getLegalView("privacy", { version: "previous" }), "privacy");
});

void test("문서 링크는 해당 약관, 개정안 또는 구분된 동의문을 연다", () => {
  for (const [view, href] of Object.entries(legalUrls)) {
    const { pathname, searchParams } = new URL(href, "https://hometogether.kr");
    const area = pathname === "/terms" ? "service" : "privacy";
    assert.equal(getLegalView(area, Object.fromEntries(searchParams)), view);
  }
});

void test("다른 분류의 문서나 중복·충돌한 조건은 기본 개정안으로 돌아간다", () => {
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
    assert.equal(getLegalView("service", query), "serviceDraft");
    assert.equal(getLegalView("privacy", query), "privacyDraft");
  }
  assert.equal(getLegalView("service", { tab: "gender" }), "serviceDraft");
  assert.equal(getLegalView("privacy", { tab: "location" }), "privacyDraft");
});
