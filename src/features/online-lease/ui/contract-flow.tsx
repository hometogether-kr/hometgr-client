"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import type { LeaseResult } from "@/domains/online-lease";

import {
  fetchLeaseView,
  type LeaseClient,
  leaseClient,
  LeaseError,
  type LeaseView,
  messageFor,
  type PageAccess,
} from "../api/browser";
import { type EditStep, firstStep } from "../model/form";
import { useLeaseTask } from "../model/use-lease-task";
import { Field, Note, Row, Screen, Shell, SupportLink, supportUrl } from "./controls";
import { LeaseEditor } from "./editor";
import { LeaseSigning, period } from "./signing";

import styles from "./lease.module.css";

function Verify({ api, access }: { api: LeaseClient; access: PageAccess }) {
  const [last4, setLast4] = useState(""),
    [denied, setDenied] = useState(false);
  const task = useLeaseTask();
  if (!access.csrf)
    return (
      <Screen
        title={"계약 링크를\n다시 확인해 주세요"}
        description="알림톡에서 계약 링크를 다시 열어 주세요."
        action="새 링크 요청"
        onAction={() => window.open(supportUrl, "_blank", "noopener,noreferrer")}
      >
        <Note>계속 열리지 않으면 담당자에게 새 링크를 요청해 주세요.</Note>
        <SupportLink />
      </Screen>
    );
  async function submit() {
    await task.run(async () => {
      if (!/^\d{4}$/.test(last4)) {
        task.setError("휴대폰 번호 끝 4자리를 입력해 주세요.");
        document.getElementById("last4")?.focus();
        return;
      }
      try {
        await api.exchange(last4);
        window.location.replace("/host-contracts/open/" + access.flow);
      } catch (cause) {
        if (cause instanceof LeaseError && cause.code === "ACCESS_DENIED") {
          setDenied(true);
          return;
        }
        throw cause;
      }
    });
  }
  return (
    <Screen
      title={denied ? "번호를 다시\n확인해 주세요" : "계약을 시작할게요"}
      description={
        denied
          ? "계약 안내를 받은 번호의 끝 4자리입니다."
          : "계약 안내를 받은 휴대폰 번호의\n끝 4자리를 입력해 주세요."
      }
      action={denied ? "다시 확인" : "확인하고 계속"}
      onAction={() => void submit()}
      busy={task.busy}
      error={task.error}
    >
      <Field
        name="last4"
        label="휴대폰 번호 끝 4자리"
        inputMode="numeric"
        maxLength={4}
        value={last4}
        change={(v) => setLast4(v.replace(/\D/g, ""))}
      />
      <Note>
        {denied
          ? "입력한 정보가 일치하지 않습니다. 번호와 계약 링크를 다시 확인해 주세요."
          : "등록된 번호와 일치하면 계약 정보를 확인하고 입력할 수 있어요."}
      </Note>
      <SupportLink />
    </Screen>
  );
}
function Complete({
  api,
  initial,
  view,
}: {
  api: LeaseClient;
  initial: Extract<LeaseResult, { status: "completed" }>;
  view: LeaseView;
}) {
  const [result, setResult] = useState(initial),
    task = useLeaseTask(),
    ready = result.pdfStatus === "ready",
    attention = result.pdfStatus === "needs_attention";
  const address = view.saved?.input.address;
  return (
    <Screen
      tag="계약 체결 완료"
      title={"계약이\n완료되었어요"}
      description={
        ready
          ? "집주인과 주식회사 핀타의 서명이\n완료되었습니다."
          : "계약서 사본을 준비하고 있습니다."
      }
      busy={task.busy}
      action={ready ? "계약서 받기" : "준비 상태 확인"}
      onAction={() =>
        void task.run(async () => {
          if (ready) {
            await api.download();
            return;
          }
          const latest = await api.result();
          if (latest.status === "completed") setResult(latest);
        })
      }
      error={task.error}
    >
      <dl>
        {ready && address && <Row label="계약 주택">{address}</Row>}
        <Row label="계약 기간">
          {period(view.summary.contractStartDate, view.summary.contractEndDate)}
        </Row>
        {ready && (
          <Row label="체결 일시">
            {new Intl.DateTimeFormat("sv-SE", {
              timeZone: "Asia/Seoul",
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
              hourCycle: "h23",
            })
              .format(new Date(result.completedAt))
              .replaceAll("-", ".")}
          </Row>
        )}
      </dl>
      <Note>
        {attention
          ? "계약서 사본 준비에 담당자 확인이 필요합니다."
          : ready
            ? "계약서 사본 안내를 등록된 연락처로 보내드립니다."
            : "사본이 준비되면 등록된 연락처로 안내해 드립니다.\n서명을 다시 하실 필요는 없습니다."}
      </Note>
      <SupportLink />
    </Screen>
  );
}
function Workflow({
  api,
  access,
  initial,
}: {
  api: LeaseClient;
  access: PageAccess;
  initial: LeaseView;
}) {
  const [view, setView] = useState(initial),
    [edit, setEdit] = useState<EditStep | null>(
      initial.document ? null : firstStep(initial.saved?.input ?? {}),
    );
  const [verify, setVerify] = useState(false),
    [revision, setRevision] = useState(0),
    [useAttempt, setUseAttempt] = useState(true);
  const [notice, setNotice] = useState("");
  async function refresh() {
    const latest = await fetchLeaseView(api, access.purpose);
    setView(latest);
    setUseAttempt(false);
    setRevision((n) => n + 1);
    setEdit(latest.document ? null : firstStep(latest.saved?.input ?? {}));
    setNotice("계약 상태가 바뀌었어요. 최신 내용을 확인해 주세요.");
  }
  if (view.result.status === "completed")
    return <Complete api={api} view={view} initial={view.result} />;
  if (view.result.status === "closed" || access.purpose === "copy")
    return (
      <Screen title="계약 상태를 확인해 주세요" description="이 링크에서 계약을 진행할 수 없어요.">
        <SupportLink />
      </Screen>
    );
  if (verify) return <Verify api={api} access={access} />;
  if (!view.saved)
    return (
      <Screen title="계약 정보를 확인할 수 없어요">
        <SupportLink />
      </Screen>
    );
  const content =
    edit || !view.document ? (
      <LeaseEditor
        key={"edit" + revision}
        api={api}
        initial={view.saved}
        savedSummary={view.summary}
        initialStep={edit ?? "bank"}
        onBack={() => setVerify(true)}
        onReview={(saved, summary, document) => {
          setView({ ...view, saved, summary, document });
          setUseAttempt(false);
          setEdit(null);
          setNotice("");
        }}
      />
    ) : (
      <LeaseSigning
        key={view.document.documentHash + revision}
        api={api}
        access={useAttempt ? access : { ...access, attempt: null }}
        document={view.document}
        input={view.saved.input}
        summary={view.summary}
        onEdit={(step) => {
          setEdit(step);
          setNotice("");
        }}
        onComplete={(result) => setView({ ...view, result })}
        onStale={refresh}
      />
    );
  return (
    <>
      {notice && (
        <p role="status" className={styles.changeNotice}>
          {notice}
        </p>
      )}
      {content}
    </>
  );
}
export function ContractFlow({ access }: { access: PageAccess }) {
  const api = leaseClient(access.flow, access.csrf);
  const query = useQuery({
    queryKey: ["online-lease", access.flow],
    queryFn: () => fetchLeaseView(api, access.purpose),
    enabled: access.authenticated,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  let content;
  if (!access.authenticated) content = <Verify api={api} access={access} />;
  else if (query.isError)
    content = (
      <Screen
        title="계약 정보를 확인해 주세요"
        description={messageFor(query.error)}
        action="다시 확인"
        onAction={() => window.location.reload()}
      >
        <SupportLink />
      </Screen>
    );
  else if (!query.data)
    content = (
      <Screen title="계약 정보를 확인하고 있어요">
        <p role="status">잠시만 기다려 주세요.</p>
      </Screen>
    );
  else content = <Workflow api={api} access={access} initial={query.data} />;
  return <Shell>{content}</Shell>;
}
