"use client";

import Image from "next/image";

import { BtnCta } from "@/shared/ui/btn-cta";
import { Modal } from "@/shared/ui/modal";

export function ListingRevisionComplete({
  open,
  onContinue,
  onReturn,
  onClose = onContinue,
}: {
  open: boolean;
  onContinue: () => void;
  onReturn: () => void;
  onClose?: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      closeButton="none"
      title="매물 정보가 저장되었습니다"
      classNames={{
        overlay: "bg-black/54",
        dialog: "md:w-[588px]",
        panel: "gap-6 rounded-[20px] md:px-12 md:py-12",
        header: "sr-only",
      }}
    >
      <div className="flex flex-col items-center gap-6 text-center">
        <Image
          src="/images/listing-management/revision-complete.svg"
          width={80}
          height={80}
          alt=""
        />
        <div className="flex flex-col gap-3">
          <p className="text-[24px] leading-[1.4] font-semibold text-grayscale-900">
            매물 정보가 저장되었습니다
          </p>
          <p className="text-sm leading-[1.6] text-grayscale-700">
            수정사항이 바로 반영됐어요. 내 방 목록에서 확인할 수 있어요.
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <BtnCta variant="stroke" className="flex-1 px-3 text-[13px]" onClick={onReturn}>
          내 방 목록으로 돌아가기
        </BtnCta>
        <BtnCta className="flex-1" onClick={onContinue}>
          계속 수정하기
        </BtnCta>
      </div>
    </Modal>
  );
}
