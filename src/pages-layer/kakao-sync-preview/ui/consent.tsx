import { useState } from "react";

import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Checkbox } from "@/shared/ui/checkbox";

import { type Member, people } from "../model/preview";
import { Heading, Panel } from "./preview-frame";

interface Choice {
  label: string;
  required: boolean;
  detail?: string;
  href?: string;
}

function getChoices(existing: boolean): Choice[] {
  return [
    {
      label: "카카오 개인정보 제공",
      required: true,
      detail: existing
        ? "연령대, 생일, 출생 연도"
        : "이름, 이메일, 전화번호, 연령대, 생일, 출생 연도",
    },
    { label: existing ? "개정 이용약관" : "홈투게더 이용약관", required: true, href: ROUTES.terms },
    { label: "개인정보 수집·이용", required: true, href: ROUTES.privacyPolicy + "?tab=collection" },
    { label: "카카오 성별 정보 제공", required: false },
    {
      label: "비공개 프로필 성별 자동 입력",
      required: false,
      href: ROUTES.privacyPolicy + "?tab=gender",
    },
  ];
}

function Tick({ mixed }: { mixed?: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-full"
      fill="none"
      stroke="white"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={mixed ? "M3 8h10" : "M3 8l3.5 3.5L13 5"} />
    </svg>
  );
}

function Option({
  id,
  checked,
  mixed,
  onChange,
  children,
}: {
  id: string;
  checked: boolean;
  mixed?: boolean;
  onChange: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-11 flex-1 items-center gap-2 rounded-md focus-within:ring-2 focus-within:ring-primary-500">
      <Checkbox
        id={id}
        size="24"
        checked={checked}
        indeterminate={mixed}
        onChange={onChange}
        checkIcon={<Tick />}
        indeterminateIcon={<Tick mixed />}
      />
      <label htmlFor={id} className="flex-1 cursor-pointer py-2">
        {children}
      </label>
    </div>
  );
}

export function Consent({
  member,
  onAgree,
  onCancel,
}: {
  member: Member;
  onAgree: (includeGender: boolean) => void;
  onCancel: () => void;
}) {
  const existing = member === "existing";
  const choices = getChoices(existing);
  const [selected, setSelected] = useState<boolean[]>(() => choices.map(() => false));
  const required = choices.every((choice, i) => !choice.required || selected[i]);
  const all = selected.every(Boolean);
  return (
    <Panel>
      <p className="mb-3 text-label-1 font-semibold text-primary-600">카카오싱크 동의 화면 예시</p>
      <Heading
        detail={
          existing
            ? "기존에 동의한 정보는 유지돼요. 새로 필요한 항목을 확인해 주세요."
            : "가입에 필요한 정보와 약관을 확인해 주세요."
        }
      >
        {existing ? "추가 동의가 필요해요" : "홈투게더 간편가입"}
      </Heading>
      <div className="mt-5 flex items-center gap-3 rounded-xl bg-grayscale-70 px-4 py-3">
        <span
          aria-hidden="true"
          className="grid size-10 place-items-center rounded-full bg-primary-100 font-semibold text-primary-600"
        >
          {people[member].name[0]}
        </span>
        <div>
          <p className="font-semibold">{people[member].name}</p>
          <p className="text-label-2 text-grayscale-600">{people[member].email}</p>
        </div>
      </div>
      <div className="mt-3 border-b border-grayscale-200 py-2 font-semibold">
        <Option
          id="all"
          checked={all}
          mixed={!all && selected.some(Boolean)}
          onChange={() => setSelected(selected.map(() => !all))}
        >
          전체 동의
        </Option>
      </div>
      <div className="py-2 text-label-1 text-grayscale-800">
        {choices.map(({ required, label, detail, href }, index) => (
          <div className="flex items-center gap-1" key={label}>
            <Option
              id={`choice-${index}`}
              checked={selected[index]}
              onChange={() => setSelected(selected.map((v, i) => (i === index ? !v : v)))}
            >
              <span
                className={
                  required ? "mr-1 font-semibold text-primary-600" : "mr-1 text-grayscale-600"
                }
              >
                {required ? "[필수]" : "[선택]"}
              </span>
              {label}
              {detail && (
                <span className="mt-1 block text-label-2 text-grayscale-600">{detail}</span>
              )}
            </Option>
            {href && (
              <a
                className="shrink-0 px-1 py-3 text-label-2 text-grayscale-600 underline underline-offset-2"
                href={href}
                aria-label={label + " 보기 (새 창)"}
                target="_blank"
                rel="noopener noreferrer"
              >
                보기
              </a>
            )}
          </div>
        ))}
      </div>
      <p className="mb-5 text-label-2 text-grayscale-600">
        선택 항목 두 개에 모두 동의한 경우에만 성별을 입력해요. 동의하지 않아도 서비스를 이용할 수
        있어요.
      </p>
      <BtnCta size="l" disabled={!required} onClick={() => onAgree(all)}>
        {existing ? "동의하고 계정 연결하기" : "동의하고 가입하기"}
      </BtnCta>
      <button
        type="button"
        className="mt-2 min-h-11 text-label-1 text-grayscale-600"
        onClick={onCancel}
      >
        동의 취소
      </button>
    </Panel>
  );
}
