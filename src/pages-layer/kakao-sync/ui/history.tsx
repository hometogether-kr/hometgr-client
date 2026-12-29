import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";

import {
  type ReservationViewer,
  useVisitReservations,
  visitStatusLabels,
} from "@/domains/reservation";
import { fetchMemberContracts, fetchMemberPayment, userQueryKeys } from "@/domains/user";
import { BtnCta } from "@/shared/ui/btn-cta";
import { TextField } from "@/shared/ui/text-field";

function Reservations({ viewer, accountId }: { viewer: ReservationViewer; accountId: string }) {
  const [page, setPage] = useState(1);
  const visits = useVisitReservations(viewer, accountId, "all", page);
  if (visits.isLoading) return <p role="status">예약을 불러오고 있어요.</p>;
  if (!visits.data) return <p role="alert">예약을 불러오지 못했어요.</p>;
  if (!visits.data.total) return <p>방문예약 내역이 없어요.</p>;
  const pages = Math.ceil(visits.data.total / visits.data.limit);
  return (
    <>
      <ul className="divide-y divide-grayscale-100">
        {visits.data.items.map((item) => (
          <li className="py-3" key={item.id}>
            <p className="font-semibold">{item.room.title}</p>
            <p className="mt-1 text-grayscale-600">
              {item.reservationNumber} · {visitStatusLabels[item.status]}
            </p>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <div className="flex items-center justify-center gap-4 py-2">
          <BtnCta
            variant="stroke"
            size="xs"
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
          >
            이전
          </BtnCta>
          {page} / {pages}
          <BtnCta
            variant="stroke"
            size="xs"
            disabled={page >= pages}
            onClick={() => setPage(page + 1)}
          >
            다음
          </BtnCta>
        </div>
      )}
    </>
  );
}

function Contracts({ accountId }: { accountId: string }) {
  const contracts = useQuery({
    queryKey: [...userQueryKeys.profiles(), accountId, "contract-history"],
    queryFn: ({ signal }) => fetchMemberContracts(signal),
  });
  if (contracts.isLoading) return <p role="status">계약을 불러오고 있어요.</p>;
  if (!contracts.data) return <p role="alert">계약을 불러오지 못했어요.</p>;
  if (!contracts.data.length) return <p>계약 내역이 없어요.</p>;
  return (
    <ul className="divide-y divide-grayscale-100">
      {contracts.data.map((item) => (
        <li className="py-3" key={item.id}>
          <p className="font-semibold">{item.period}</p>
          <p className="mt-1 text-grayscale-600">
            월세 {item.monthlyRent.toLocaleString("ko-KR")}원 · {item.status}
          </p>
        </li>
      ))}
    </ul>
  );
}

function Payment({ accountId }: { accountId: string }) {
  const [value, setValue] = useState("");
  const [id, setId] = useState("");
  const payment = useQuery({
    queryKey: [...userQueryKeys.profiles(), accountId, "payment", id],
    queryFn: ({ signal }) => fetchMemberPayment(id, signal),
    enabled: !!id,
    retry: false,
  });
  const valid = z.uuid().safeParse(value.trim()).success;
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) setId(value.trim());
      }}
    >
      <TextField
        label="결제번호"
        placeholder="결제번호를 입력해 주세요"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setId("");
        }}
        error={value && !valid ? "결제번호 형식을 확인해 주세요." : undefined}
      />
      <BtnCta
        variant="stroke"
        className="w-full"
        size="s"
        type="submit"
        disabled={!valid || payment.isFetching}
      >
        결제 조회
      </BtnCta>
      {payment.data && (
        <p role="status">
          {payment.data.amount.toLocaleString("ko-KR")}원 · {payment.data.status}
        </p>
      )}
      {payment.isError && (
        <p role="alert">결제 내역을 확인하지 못했어요. 결제번호를 확인해 주세요.</p>
      )}
      <p className="text-label-1 text-grayscale-600">
        결제번호를 모르시면{" "}
        <a className="underline" href="mailto:contact@hometogether.kr">
          고객센터
        </a>
        로 문의해 주세요.
      </p>
    </form>
  );
}

export function History({
  accountId,
  viewer,
  back,
}: {
  accountId: string;
  viewer: ReservationViewer;
  back: () => void;
}) {
  const [tab, setTab] = useState("방문예약");
  return (
    <>
      <h1 className="text-title-3 font-bold">기존 거래 내역</h1>
      <p className="mt-2 text-body-2 text-grayscale-600">
        필수 동의 전에는 본인 내역을 조회만 할 수 있어요.
      </p>
      <div className="my-5 flex gap-2 border-b border-grayscale-100">
        {(viewer === "student" ? ["방문예약", "계약", "결제"] : ["방문예약", "계약"]).map(
          (label) => (
            <button
              key={label}
              type="button"
              aria-pressed={tab === label}
              className="min-h-11 flex-1 text-body-2 font-semibold text-grayscale-600 aria-pressed:border-b-2 aria-pressed:border-primary-500 aria-pressed:text-primary-600"
              onClick={() => setTab(label)}
            >
              {label}
            </button>
          ),
        )}
      </div>
      <div className="text-body-2">
        {tab === "방문예약" && <Reservations accountId={accountId} viewer={viewer} />}
        {tab === "계약" && <Contracts accountId={accountId} />}
        {tab === "결제" && viewer === "student" && <Payment accountId={accountId} />}
      </div>
      <BtnCta className="mt-7" onClick={back}>
        동의 안내로 돌아가기
      </BtnCta>
    </>
  );
}
