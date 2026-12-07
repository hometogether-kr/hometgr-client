const dateTimeFormatter = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "long",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatReservationDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value));
}

const dayMilliseconds = 24 * 60 * 60 * 1000;
const seoulOffset = 9 * 60 * 60 * 1000;

export function getVisitDayLabel(startsAt: string, serverTime: number): string | null {
  const startDay = Math.floor((Date.parse(startsAt) + seoulOffset) / dayMilliseconds);
  const today = Math.floor((serverTime + seoulOffset) / dayMilliseconds);
  const days = startDay - today;
  return days === 0 ? "D-Day" : days > 0 ? `D-${days}` : null;
}
