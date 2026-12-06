import type { ReservationViewer, VisitParticipant } from "../model/visit-reservation";

const contactTimes = {
  morning: "오전",
  afternoon: "오후",
  lateAfternoon: "늦은 오후",
  evening: "저녁",
};

export function ReservationHostCard({
  participant,
  viewer,
}: {
  participant: VisitParticipant;
  viewer: ReservationViewer;
}) {
  if (!participant.name && !participant.introduction && !participant.contactTime) return null;
  return (
    <section className="space-y-2 rounded-[20px] border border-grayscale-200 bg-white p-5 md:p-7">
      <h2 className="text-headline-1 font-semibold text-grayscale-900">
        {viewer === "host" ? "신청자 정보" : "집주인 정보"}
      </h2>
      {participant.name && (
        <p className="text-body-1 font-semibold text-grayscale-800">{participant.name}</p>
      )}
      {participant.introduction && (
        <p className="text-body-2 break-words whitespace-pre-wrap text-grayscale-700">
          {participant.introduction}
        </p>
      )}
      {participant.contactTime && (
        <p className="text-label-1 text-grayscale-600">
          선호 연락 시간 {contactTimes[participant.contactTime]}
        </p>
      )}
    </section>
  );
}
