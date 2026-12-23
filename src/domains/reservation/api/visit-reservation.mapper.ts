import type {
  VisitRequestContext,
  VisitReservationCard,
  VisitReservationResult,
  VisitRoom,
} from "../model/visit-reservation";
import type {
  VisitCardDto,
  VisitDetailResultDto,
  VisitRequestContextDto,
  VisitRoomDto,
} from "./visit-reservation.schema";

function toVisitRoom(room: VisitRoomDto): VisitRoom {
  return {
    id: room.id,
    title: room.title,
    subtitle: room.subtitle,
    region: room.access.region.displayName,
    thumbnailUrl: room.thumbnail.state === "available" ? room.thumbnail.readUrl : null,
    availableForRequest: room.availability === "available",
    monthlyRentKrw: room.monthlyRentKrw,
    depositKrw: room.depositKrw,
  };
}

export function toVisitRequestContext(dto: VisitRequestContextDto): VisitRequestContext {
  return { ...dto, room: toVisitRoom(dto.room) };
}

export function toVisitReservationCard(dto: VisitCardDto): VisitReservationCard {
  return {
    id: dto.id,
    reservationNumber: dto.reservationNumber,
    version: dto.version,
    status: dto.visitStatus,
    createdAt: dto.createdAt,
    responseDeadlineAt: dto.responseDeadlineAt,
    candidates: dto.candidates,
    visit: dto.currentVisit,
    room: toVisitRoom(dto.room),
    participant:
      "host" in dto
        ? {
            name: dto.host.displayName,
            introduction: dto.host.introduction,
            contactTime: dto.host.preferredContactTime,
          }
        : {
            name: dto.student.displayName,
            introduction: dto.student.introductionSnapshot,
          },
    review: dto.review,
    termination: dto.termination,
    actions: dto.actions,
  };
}

export function toVisitReservationResult({
  serverNow,
  reservation,
}: VisitDetailResultDto): VisitReservationResult {
  const { address } = reservation;
  const building = address.buildingLocation;
  const detail =
    address.visibility === "full" && address.fullAccessUntilExclusive ? address.detail : null;
  const full = detail
    ? [
        detail.addressRoad || detail.addressJibun,
        detail.buildingDong?.replace(/(?<=\d)$/u, "동"),
        detail.unitNumber?.replace(/(?<=\d)$/u, "호"),
        detail.floor === null ? null : `${detail.floor}층`,
        detail.addressDetail,
      ]
        .filter(Boolean)
        .join(" ")
    : null;

  return {
    serverNow,
    reservation: {
      ...toVisitReservationCard(reservation),
      address: {
        building: building?.addressRoad || building?.addressJibun || null,
        approximate: address.approximateLocation,
        full: full || null,
        fullAccessUntilExclusive: detail ? address.fullAccessUntilExclusive : null,
      },
      reapplicationRecommended: reservation.reapplication.recommended,
    },
  };
}
