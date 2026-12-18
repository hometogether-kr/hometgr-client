import { ROUTES } from "@/shared/config";

export function HostConsultationButton() {
  return (
    <a
      href={ROUTES.rentDiagnosis(1)}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-[58px] w-full max-w-[490px] items-center justify-center gap-[14px] rounded-2xl bg-primary-500 px-4 text-center text-base leading-[26px] font-bold tracking-[-0.01em] text-white transition-opacity hover:opacity-80 md:px-9 md:text-xl"
    >
      우리 집은 얼마 받을 수 있는지 상담하기 <span aria-hidden="true">›</span>
      <span className="sr-only">새 창에서 열기</span>
    </a>
  );
}
