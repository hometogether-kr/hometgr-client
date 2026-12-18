import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface StartCardBaseProps {
  title: string;
  description: string;
  illustration: ReactNode;
  /** 데스크톱 카드 하단 문구 (기본: "등록하기") */
  actionLabel?: string;
}

const CARD_CLASS_NAME =
  "flex w-full flex-col items-start rounded-2xl bg-[#fafcff] px-5 py-4 text-left md:mx-auto md:max-w-[568px] md:min-h-[412px] md:rounded-[32px] md:px-9 md:py-10";

function CardBody({
  title,
  description,
  illustration,
  actionLabel = "등록하기",
}: StartCardBaseProps) {
  return (
    <div className="flex w-full grow flex-col items-start justify-between gap-4 md:gap-6">
      <div className="flex flex-col items-start gap-2">
        <h2 className="text-lg leading-[1.4] font-semibold text-[#0a0d10] md:text-[32px] md:leading-[52px] md:font-bold">
          {title}
        </h2>
        <p className="text-sm leading-[1.5] font-medium text-[#566171] md:text-2xl md:leading-[1.54]">
          {description}
        </p>
      </div>
      <div className="flex w-full items-end justify-end md:justify-between">
        <span className="hidden items-center gap-5 md:flex">
          <span
            aria-hidden="true"
            className="flex size-16 shrink-0 items-center justify-center rounded-full bg-[#efeff0]"
          >
            <Image alt="" src="/images/host-web/arrow.svg" width={28} height={28} />
          </span>
          <span className="text-2xl leading-[1.54] font-medium whitespace-nowrap text-[#566171]">
            {actionLabel}
          </span>
        </span>
        <div className="relative size-[84px] overflow-clip md:size-[172px]">{illustration}</div>
      </div>
    </div>
  );
}

export interface StartLinkCardProps extends StartCardBaseProps {
  href: string;
}

/**
 * - 모바일(Figma 538:18748): 세로 스택 카드, 우측 하단 84px 일러스트
 * - 데스크톱(Figma 420:6593): 568px 카드 2열, 172px 일러스트 + "등록하기" 링크
 */
export function StartLinkCard({ href, ...cardProps }: StartLinkCardProps) {
  return (
    <Link href={href} className={CARD_CLASS_NAME}>
      <CardBody {...cardProps} />
    </Link>
  );
}

export interface StartButtonCardProps extends StartCardBaseProps {
  onClick?: () => void;
  disabled?: boolean;
}

/** 이동 전에 확인할 값이 있어 링크로 만들 수 없는 카드 */
export function StartButtonCard({ onClick, disabled, ...cardProps }: StartButtonCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${CARD_CLASS_NAME} disabled:cursor-not-allowed disabled:opacity-60 md:min-h-[416px]`}
    >
      <CardBody {...cardProps} />
    </button>
  );
}
