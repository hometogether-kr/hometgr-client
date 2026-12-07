import { visitContactTimeLabels, type VisitParticipant } from "../model/visit-reservation";
import { ReservationParticipantAvatar } from "./reservation-participant-avatar";

export function ReservationHostCard({ participant }: { participant: VisitParticipant }) {
  if (!participant.name && !participant.introduction && !participant.contactTime) return null;
  return (
    <section className="space-y-6 rounded-[20px] border border-grayscale-300/70 p-5 md:px-9 md:py-8">
      <h2 className="text-headline-1 font-semibold text-grayscale-900 md:text-title-3">
        호스트 정보
      </h2>
      <div className="flex items-start gap-5">
        <ReservationParticipantAvatar className="size-14 md:size-20" />
        <div className="min-w-0 space-y-2 pt-1">
          {participant.name && (
            <p className="text-headline-1 font-semibold break-words text-grayscale-900">
              {participant.name} 집주인
            </p>
          )}
          {participant.introduction && (
            <p className="text-body-2 break-words whitespace-pre-wrap text-grayscale-700">
              {participant.introduction}
            </p>
          )}
          {participant.contactTime && (
            <p className="text-label-1 text-grayscale-600">
              선호 연락 시간 {visitContactTimeLabels[participant.contactTime]}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
