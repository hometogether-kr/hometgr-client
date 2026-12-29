import assert from "node:assert/strict";
import { test } from "node:test";

import { ApiError } from "@/shared/api";

import { fetchMemberPayments } from "./member-activity";
import { userQueryKeys } from "./user-query-keys";

const payment = {
  id: "00000000-0000-4000-8000-000000000001",
  reservationId: "00000000-0000-4000-8000-000000000002",
  paymentType: "rent",
  amountKrw: 350000,
  paymentStatus: "completed",
  createdAt: "2026-12-01T01:00:00Z",
  paidAt: "2026-12-01T01:10:00Z",
  refundedAt: null,
};
const page = { page: 2, limit: 5, totalPages: 2, total: 8 };
const signal = new AbortController().signal;

void test("결제 목록은 본인 조회 경로에 페이지와 건수만 전송하고 환불·결제·생성 시각을 구분한다", async (t) => {
  const refundedAt = "2026-12-02T12:00:00+09:00";
  const items = [
    {
      ...payment,
      id: "00000000-0000-4000-8000-000000000003",
      paymentStatus: "refundCompleted",
      refundedAt,
    },
    payment,
    {
      ...payment,
      id: "00000000-0000-4000-8000-000000000004",
      paymentType: "deposit",
      paymentStatus: "pending",
      paidAt: null,
    },
  ];
  const request = t.mock.method(globalThis, "fetch", () =>
    Promise.resolve(Response.json({ ...page, items })),
  );

  const result = await fetchMemberPayments(2, 5, signal);
  assert.equal(request.mock.callCount(), 1);
  const [url, init] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/bff/me/payments?page=2&limit=5");
  assert.equal(init?.method, "GET");
  assert.equal(init?.signal, signal);
  assert.equal(result.page, 2);
  assert.equal(result.totalPages, 2);
  assert.equal(result.total, 8);
  assert.deepEqual(
    result.items.map(({ type, amount, statusLabel, date, dateLabel }) => [
      type,
      amount,
      statusLabel,
      date,
      dateLabel,
    ]),
    [
      ["월세", 350000, "환불 완료", refundedAt, "환불"],
      ["월세", 350000, "결제 완료", payment.paidAt, "결제"],
      ["보증금", 350000, "결제 대기", payment.createdAt, "생성"],
    ],
  );
});

void test("결제 내역이 없는 응답과 잘못된 응답을 구분한다", async (t) => {
  const request = t.mock.method(globalThis, "fetch", () =>
    Promise.resolve(Response.json({ ...page, items: [{ ...payment, amountKrw: -1 }] })),
  );
  request.mock.mockImplementationOnce(() =>
    Promise.resolve(Response.json({ page: 1, limit: 5, totalPages: 1, total: 0, items: [] })),
  );
  assert.deepEqual(await fetchMemberPayments(1, 5, signal), {
    page: 1,
    totalPages: 1,
    total: 0,
    items: [],
  });
  await assert.rejects(
    fetchMemberPayments(2, 5, signal),
    (error) => error instanceof ApiError && error.kind === "contract",
  );
});

void test("결제 목록 캐시는 본인 정보 하위에서 회원과 페이지별로 분리한다", () => {
  const key = userQueryKeys.payments("one", 1, 5);
  assert.deepEqual(key.slice(0, userQueryKeys.profiles().length), userQueryKeys.profiles());
  assert.notDeepEqual(key, userQueryKeys.payments("two", 1, 5));
  assert.notDeepEqual(key, userQueryKeys.payments("one", 2, 5));
});
