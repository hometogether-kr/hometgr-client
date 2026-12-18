"use client";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import Link from "next/link";

import {
  fetchHostRooms,
  findResumableDraft,
  hostRoomQueryKeys,
  useListingDrafts,
} from "@/domains/listing-draft";
import { useSession } from "@/domains/user";
import { ROUTES } from "@/shared/config";
import { GnbMobile } from "@/widgets/gnb-mobile";
import { Navigation } from "@/widgets/navigation";

import { ResumeDraftCard } from "./resume-draft-card";
import { StartLinkCard } from "./start-card";

export function ListingStartPage() {
  const { account } = useSession();
  const rooms = useQuery({
    queryKey: hostRoomQueryKeys.list(),
    queryFn: ({ signal }) => fetchHostRooms(signal),
    refetchOnMount: "always",
  });
  const { drafts, error, isLoading } = useListingDrafts();
  const draft = findResumableDraft(drafts);
  const first = rooms.isSuccess && rooms.data.length === 0;
  const prompt = first && !rooms.isFetching && !draft && !isLoading && !error;
  return (
    <div className="min-h-screen bg-[#f5f9ff]">
      <div className="md:hidden">
        <GnbMobile variant="logo" />
      </div>
      <div className="hidden md:block">
        <Navigation />
      </div>
      <main className="flex items-center justify-center px-5 py-8 md:min-h-[calc(100svh-52px)] md:px-10 md:pt-12 md:pb-[100px]">
        <div className="flex w-full max-w-[1180px] flex-col items-start gap-6 md:gap-20">
          <header className="flex w-full flex-col items-start gap-3 md:max-w-[729px] md:gap-4">
            <div className="flex w-full flex-col items-start gap-2">
              <p className="text-sm leading-[1.4] font-semibold whitespace-nowrap text-[#1c6fe3] md:text-2xl md:tracking-[-0.24px]">
                Host
              </p>
              <h1 className="w-full text-[22px] leading-[1.4] font-semibold tracking-[-0.22px] text-[#0a0d10] md:text-[40px] md:leading-[1.3] md:tracking-[-0.8px]">
                {rooms.isPending
                  ? "매물 등록 이력을 확인하고 있어요."
                  : first
                    ? (account?.name?.trim() ? account.name.trim() + "님, " : "") +
                      "첫 방을 등록해 보세요"
                    : "매물 등록을 단계별로 바로 시작할 수 있어요."}
              </h1>
            </div>
            <p className="w-full text-sm leading-[1.5] font-medium text-[#566171] md:text-xl md:leading-[1.4] md:tracking-[-0.2px]">
              {prompt
                ? "방 등록이 처음이라면 담당 매니저와 무료로 상담해 보세요."
                : "직접 등록이 어려운 경우, 소유자의 동의를 받은 가족이나 보호자가 대신 등록할 수 있어요."}
            </p>
          </header>
          <div className="relative grid w-full grid-cols-1 gap-3 md:gap-8 lg:grid-cols-2 lg:items-center lg:gap-[44px]">
            <StartLinkCard
              title="새 매물 등록하기"
              description="주소, 가격, 사진, 방문일정을 처음부터 등록"
              href={ROUTES.listing.checklist}
              illustration={
                <span className="absolute inset-[1.75%]">
                  <Image alt="" src="/figma/illust-new-4017aefc.svg" fill />
                </span>
              }
            />
            {draft && (
              <ResumeDraftCard
                draft={draft}
                illustration={
                  <span className="absolute inset-[5.81%_4.86%]">
                    <Image alt="" src="/figma/illust-draft-b4228895.svg" fill />
                  </span>
                }
              />
            )}
            {prompt && (
              <StartLinkCard
                title="담당 매니저에게 컨설팅 받기(무료)"
                description="방 준비부터 월세 책정까지 함께 상의해 보세요."
                actionLabel="카카오톡 상담하기"
                href="https://pf.kakao.com/_ZgxaxiX"
                illustration={
                  <>
                    <span className="absolute inset-[18%_21.05%_16%_46.05%]">
                      <Image alt="" src="/images/host-web/rear.svg" fill />
                    </span>
                    <span className="absolute inset-[11%_43.42%_11%_21.05%]">
                      <Image alt="" src="/images/host-web/front.svg" fill />
                    </span>
                  </>
                }
              />
            )}
            {prompt && (
              <nav
                className="mt-4 flex flex-wrap gap-6 font-semibold lg:absolute lg:top-full lg:mt-10"
                aria-label="이용 안내"
              >
                <Link href={ROUTES.intro.hostGuide}>집주인 가이드 ›</Link>
                <Link href={ROUTES.intro.host + "#host-faq"}>자주 묻는 질문 ›</Link>
                <a href="https://pf.kakao.com/_ZgxaxiX">매니저에게 문의 ›</a>
              </nav>
            )}
          </div>
          {rooms.isError && (
            <button onClick={() => void rooms.refetch()}>
              매물 등록 이력을 불러오지 못했어요. 다시 시도
            </button>
          )}
          {error && (
            <button onClick={() => window.location.reload()}>
              임시저장을 불러오지 못했어요. 다시 시도
            </button>
          )}
        </div>
      </main>
    </div>
  );
}
