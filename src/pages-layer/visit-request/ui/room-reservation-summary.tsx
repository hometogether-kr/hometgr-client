import { formatMonthlyRent, formatPriceKrw } from "@/domains/listing";
import { ReservationThumbnail, type VisitRoom } from "@/domains/reservation";

export function RoomReservationSummary({ room }: { room: VisitRoom }) {
  return (
    <section className="flex flex-col gap-6 rounded-[20px] bg-grayscale-50 p-5 sm:flex-row md:gap-7 md:p-10">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-[10px] sm:h-[140px] sm:w-[140px]">
        <ReservationThumbnail
          key={room.thumbnailUrl}
          src={room.thumbnailUrl}
          alt={room.title}
          eager
        />
      </div>
      <div className="flex min-w-0 flex-col justify-center gap-2">
        {(room.subtitle || room.region) && (
          <p className="text-body-2 text-grayscale-600">{room.subtitle || room.region}</p>
        )}
        <h2 className="text-headline-1 font-bold text-grayscale-900 md:text-title-2">
          {room.title}
        </h2>
        <p className="text-body-2 font-medium text-grayscale-800 md:mt-3 md:text-headline-2">
          보증금 {formatPriceKrw(room.depositKrw)} / 월세 {formatMonthlyRent(room.monthlyRentKrw)}
        </p>
      </div>
    </section>
  );
}
