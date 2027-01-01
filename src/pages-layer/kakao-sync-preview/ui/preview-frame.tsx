import Image from "next/image";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";

import { type Member, room, type Scenario, scenarios } from "../model/preview";

export function PreviewBar({ scenario, reset }: { scenario: Scenario; reset: () => void }) {
  const router = useRouter();
  function select(id: string) {
    router.replace(`?scenario=${id}`, { scroll: false });
  }
  return (
    <header className="border-b border-grayscale-200 bg-white">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8 md:py-4">
        <div className="flex items-center gap-2 sm:gap-3">
          <Image
            src="/images/login/wordmark.svg"
            alt="홈투게더"
            width={150}
            height={27}
            className="h-auto w-[110px] min-[360px]:w-[126px] md:w-[150px]"
          />
          <span className="rounded-md bg-primary-50 px-1.5 py-1 text-caption-1 font-semibold text-primary-600">
            개발 미리보기
          </span>
        </div>
        <div className="order-3 flex w-full items-center gap-2 min-[820px]:order-none min-[820px]:ml-auto min-[820px]:w-auto">
          <div className="flex rounded-xl bg-grayscale-100 p-1" role="group" aria-label="회원 유형">
            {(["new", "existing"] as const).map((member) => (
              <button
                key={member}
                type="button"
                aria-pressed={scenario.member === member}
                onClick={() => select(member)}
                className="min-h-9 rounded-lg px-2 text-label-2 font-semibold whitespace-nowrap text-grayscale-600 aria-pressed:bg-white aria-pressed:text-primary-600 aria-pressed:shadow-sm sm:px-4 sm:text-label-1"
              >
                {member === "new" ? "신규 회원" : "기존 회원"}
              </button>
            ))}
          </div>
          <select
            aria-label="시작 상황"
            value={scenario.id}
            onChange={(event) => select(event.target.value)}
            className="h-11 min-w-0 flex-1 cursor-pointer rounded-xl border border-grayscale-200 bg-white px-2 text-label-2 font-medium text-grayscale-800 sm:flex-none sm:px-3 sm:text-label-1"
          >
            {scenarios
              .filter((item) => item.member === scenario.member)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
          </select>
        </div>
        <button
          type="button"
          onClick={reset}
          className="flex min-h-10 items-center gap-1.5 rounded-lg px-1 text-label-2 font-medium text-grayscale-600 hover:text-primary-600 sm:px-2 sm:text-label-1"
        >
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 4v6h6M3.5 10a9 9 0 1 1 2.1 8.2" />
          </svg>
          처음부터
        </button>
      </div>
    </header>
  );
}

export function Panel({
  children,
  photo,
  host,
}: {
  children: ReactNode;
  photo?: boolean;
  host?: boolean;
}) {
  return (
    <section
      className={cn(
        "flex w-full flex-col-reverse overflow-hidden rounded-[22px] border border-grayscale-200 bg-white shadow-[0_14px_44px_-18px_rgba(32,65,113,0.14)] md:flex-row",
        photo ? "max-w-[960px]" : "max-w-[540px]",
      )}
    >
      <div
        className={cn(
          "flex w-full flex-col justify-center px-5 py-7 sm:px-10 sm:py-10",
          photo && "md:min-h-[526px] md:w-[54%] lg:px-[64px] lg:py-12",
        )}
      >
        {children}
      </div>
      {photo && (
        <div className="relative h-[clamp(132px,22dvh,200px)] w-full overflow-hidden md:h-auto md:w-[46%]">
          <Image
            src={host ? "/images/listing-management/preview-room.png" : room.image}
            fill
            alt=""
            priority
            sizes="(min-width: 1024px) 448px, (min-width: 768px) 46vw, 100vw"
            className="object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/65 to-transparent px-5 pt-12 pb-5 text-white md:px-8 md:pt-32 md:pb-9">
            <p className="mb-1 text-label-2 font-medium text-white/90 md:text-body-2">
              {host ? "작성 중인 매물" : room.address}
            </p>
            <p className="text-headline-1 font-semibold md:text-title-3">
              {host ? "망원동 거실이 넓은 집" : room.title}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}

export function Heading({ children, detail }: { children: ReactNode; detail: ReactNode }) {
  return (
    <>
      <h1 className="text-title-3 font-bold tracking-[-0.025em] md:text-title-2">{children}</h1>
      <p className="mt-2 text-body-2 text-grayscale-600 md:text-body-1">{detail}</p>
    </>
  );
}

export function Login({
  member,
  start,
  host,
}: {
  member: Member;
  start: () => void;
  host: boolean;
}) {
  return (
    <Panel photo host={host}>
      <Image
        src="/images/login/welcome-desktop.svg"
        width={96}
        height={52}
        className="mb-5 h-auto w-20 md:mb-6 md:w-24"
        alt=""
      />
      <h1 className="text-title-2 font-bold tracking-[-0.03em] md:text-display-3 lg:text-display-2">
        함께 사는 일상,
        <br />
        여기서 시작해요
      </h1>
      <p className="mt-3 text-body-2 text-grayscale-600 md:mt-4 md:text-body-1">
        {member === "new"
          ? "카카오계정으로 별도 입력 없이 간편하게 가입하세요."
          : "사용하던 카카오계정으로 로그인해 주세요."}
      </p>
      <BtnCta
        variant="kakao"
        size="l"
        className="mt-8 w-full md:mt-11 md:h-14"
        onClick={start}
        leftIcon={<Image src="/images/login/kakao.svg" alt="" width={22} height={22} />}
      >
        카카오로 시작하기
      </BtnCta>
      <div className="mt-4 flex justify-center gap-4 text-label-2 text-grayscale-600">
        <a
          href={ROUTES.terms}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          이용약관
        </a>
        <a
          href={ROUTES.privacyPolicy}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:underline"
        >
          개인정보 처리방침
        </a>
      </div>
    </Panel>
  );
}
