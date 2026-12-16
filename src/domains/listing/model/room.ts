export interface RoomPrice {
  depositKrw: number | null;
  /** API와 동일한 원 단위 정수입니다. */
  monthlyRentKrw: number | null;
  maintenanceFeeKrw: number | null;
}

export interface RoomPhoto {
  id: string;
  url: string;
  alt: string;
}

/**
 * 백엔드 공개 상세 응답(`GET /rooms/:id`)의 host 요약이 `{ name, createdAt }`뿐이라
 * 신원인증·응답률·소개·홈투게더 검수 배지 등은 아직 내려오지 않는다. 없는 데이터를
 * 화면에서 만들어내지 않기 위해 실제로 채울 수 있는 필드만 남겼다.
 */
export interface RoomHost {
  id: string | null;
  name: string | null;
  /** "2022년 5월" 처럼 화면에 바로 쓰는 표시용 가입일 */
  joinedLabel: string;
}

export interface RoomHousehold {
  residentCount: number;
  residentTypeLabel: string;
  genderCompositionLabel: string;
}

export interface RoomDetail {
  /** 서버가 실제로 반환한 공개 범위. 로그인 쿠키 힌트와 별개입니다. */
  viewerAccess: "guest" | "member";
  id: string;
  /** 서버에서 생성한 제목. 누락된 레거시 응답만 지역으로 대체합니다. */
  title: string;
  /** 관리자가 입력한 선택 부제목. */
  subtitle: string | null;
  addressRegion: string | null;
  /** 회원 공개용 건물 주소만 사용하며, 비회원 응답에는 항상 null입니다. */
  buildingAddress: string | null;
  /** 비회원은 로그인 후 건물 위치 확인, 회원은 동·호수 비공개 안내. */
  addressDisclosureNote: string;
  /** 집주인 정보 페이지의 매물 요약 카드용 짧은 위치 표기 */
  locationSummary: string;
  price: RoomPrice;
  buildingTypeLabel: string;
  /** 집 전체 전용면적. v2는 등록된 평수 범위를 표시한다. */
  roomSizeLabel: string;
  /** 신규 등록(v2) 매물은 층수를 수집하지 않아 값이 없을 수 있다 */
  floor?: number;
  moveInLabel: string;
  parkingLabel: string;
  petPolicyLabel: string;
  description: string;
  currentResidentsDescription?: string;
  precautions?: string;
  capacityLabel?: string;
  minStayMonths?: number;
  facilities?: { kitchen: string; bath: string; living: string; laundry: string };
  amenities: string[];
  photos: RoomPhoto[];
  /** 전체 사진 수. 비회원에게 반환되는 대표 사진 수와 구분합니다. */
  photoCount: number;
  locationNote: string;
  /** 레거시 매물은 household 정보 자체가 없다 */
  household?: RoomHousehold;
  host: RoomHost;
  /** 현재 학생의 최신 예약. 비회원·비학생이거나 예약이 없으면 null */
  latestReservation: {
    id: string;
    status: string;
  } | null;
  /** 서버가 현재 사용자와 예약 상태를 기준으로 계산한 방문 요청 가능 여부 */
  canRequestVisit: boolean;
}
