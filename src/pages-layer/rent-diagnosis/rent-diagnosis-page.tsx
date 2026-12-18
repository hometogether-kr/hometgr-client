import Image from "next/image";

import { HostConsultationForm } from "@/features/request-host-consultation";

export function RentDiagnosisPage({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex-1 overflow-clip bg-[#f5f9ff] px-4 pb-20 text-[#1c222b] md:px-8">
      <div className="mx-auto max-w-[1200px]">
        <header className="relative isolate flex min-h-36 flex-col justify-center gap-2 pr-16 break-keep md:h-[199px] md:px-[15px] md:pt-[14px] md:pr-52">
          <h1 className="text-[24px] leading-[1.3] font-semibold tracking-[-0.04em] md:text-[36px]">
            우리 집은 월세 얼마까지 가능할까?
          </h1>
          <p className="text-sm font-semibold tracking-[-0.04em] text-[#566171] md:text-xl">
            전담 매니저가 우리 집에 맞는 조건을 알려드려요
          </p>
          <div
            aria-hidden="true"
            className="absolute top-1/2 -right-1 -z-10 w-[74px] -translate-y-1/2 md:top-10 md:right-[17px] md:w-[146px] md:translate-y-0"
          >
            <Image
              src="/images/rent-diagnosis/Star5.svg"
              width={397}
              height={361}
              alt=""
              loading="eager"
              className="absolute -top-[105%] -left-[114%] w-[272%] max-w-none"
            />
            <Image
              src="/images/rent-diagnosis/Star4.svg"
              width={397}
              height={361}
              alt=""
              loading="eager"
              className="absolute -top-[68%] -left-[95%] w-[272%] max-w-none"
            />
            <Image
              src="/images/rent-diagnosis/manager.png"
              width={146}
              height={134}
              alt=""
              loading="eager"
              className="relative aspect-[146/134] h-auto w-full object-contain object-bottom"
              unoptimized
            />
          </div>
        </header>
        <HostConsultationForm step={step} />
      </div>
    </div>
  );
}
