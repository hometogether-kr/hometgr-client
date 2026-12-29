"use client";

import { useEffect, useRef, useState } from "react";

import { BtnCta } from "@/shared/ui/btn-cta";

import { changedPhone, issues, people, type Scenario, scenarios, type Step } from "./model/preview";
import { AccessLinks, ExistingAccess } from "./ui/access";
import { Consent } from "./ui/consent";
import { Destination } from "./ui/destination";
import { Heading, Login, Panel, PreviewBar } from "./ui/preview-frame";
import { Profile } from "./ui/profile";

export function KakaoSyncPreview({ scenario }: { scenario?: string }) {
  const active = scenarios.find((item) => item.id === scenario) ?? scenarios[0];
  const [iteration, setIteration] = useState(0);

  return (
    <div className="flex min-h-dvh flex-col bg-primary-50 break-keep text-grayscale-900 [&_button:enabled]:cursor-pointer">
      <PreviewBar scenario={active} reset={() => setIteration((n) => n + 1)} />
      <PreviewSession key={active.id + iteration} scenario={active} />
    </div>
  );
}

// 이 페이지 안에서만 상태를 유지한다. 상황 전환과 새로고침 시 가상 회원도 초기화된다.
function PreviewSession({ scenario: { id, member, entry } }: { scenario: Scenario }) {
  const existing = member === "existing";
  const [step, setStep] = useState<Step>(entry);
  const [deferred, setDeferred] = useState(false);
  const [linked, setLinked] = useState(id === "linked" || id === "changed");
  const [gender, setGender] = useState(linked);
  const [phone, setPhone] = useState(people[member].phone);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  function complete(includeGender: boolean) {
    if (id === "age") {
      setStep("issue");
      return;
    }
    setGender(includeGender);
    setLinked(true);
    setStep("complete");
  }

  function content() {
    switch (step) {
      case "login":
        return (
          <Login
            member={member}
            host={id === "host"}
            start={() => setStep(linked ? "return" : existing ? "gate" : "consent")}
          />
        );
      case "gate":
        return <ExistingAccess deferred={deferred} proceed={() => setStep("consent")} />;
      case "consent":
        return (
          <Consent
            member={member}
            onAgree={complete}
            onCancel={() => {
              setDeferred(existing);
              setStep(existing ? "gate" : "cancelled");
            }}
          />
        );
      case "cancelled":
        return (
          <Panel>
            <Heading
              detail={
                existing
                  ? "로그인 후 본인의 거래 내역을 확인할 수 있어요."
                  : "필수 항목에 동의하면 가입을 다시 진행할 수 있어요."
              }
            >
              {existing ? "로그인을 취소했어요" : "가입을 취소했어요"}
            </Heading>
            <BtnCta size="l" className="mt-6" onClick={() => setStep("login")}>
              다시 시작하기
            </BtnCta>
            <AccessLinks />
          </Panel>
        );
      case "issue": {
        const issue = issues[id];
        function retry() {
          if (id === "expired") setStep("consent");
          else if (id === "age" || id === "timeout") setStep("login");
          // 이메일·전화번호 보완 및 재조회 예시는 필수 동의까지 마친 상태에서 시작한다.
          else complete(false);
        }
        return (
          <Panel>
            <Heading detail={issue.message}>{issue.title}</Heading>
            <BtnCta size="l" onClick={retry} className="mt-6">
              {issue.button}
            </BtnCta>
            <AccessLinks authenticated={existing} />
          </Panel>
        );
      }
      case "complete":
      case "return":
        return (
          <Destination
            member={member}
            completed={step === "complete"}
            host={id === "host"}
            changed={id === "changed" && phone !== changedPhone}
            showProfile={() => setStep("profile")}
          />
        );
      case "profile":
        return (
          <Profile
            member={member}
            phone={phone}
            changed={id === "changed"}
            gender={gender}
            updatePhone={setPhone}
            withdraw={() => setGender(false)}
            back={() => setStep("return")}
            logout={() => setStep("login")}
          />
        );
    }
  }

  return (
    <main
      ref={main}
      tabIndex={-1}
      className="flex flex-1 flex-col items-center justify-center px-3 py-4 outline-none sm:px-6 sm:py-9"
    >
      {content()}
      <p className="mt-5 px-4 text-center text-label-2 text-grayscale-600">
        가상 데이터로 진행하며 실제 로그인이나 회원정보 저장은 이루어지지 않아요.
      </p>
    </main>
  );
}
