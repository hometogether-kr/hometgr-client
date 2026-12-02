export interface RoomRegistrationValues {
  registrantRelationship: "owner" | "familyProxy";
  areaName: string;
  apartmentName: string;
  totalRoomCount: number;
  residentCount: number;
  offeredRoomCount: number;
  options: GuestOption[];
  kitchenUsage: FacilityUsage | null;
  washingMachineUsage: FacilityUsage | null;
  bathroomUsage: "private" | "shared" | null;
  monthlyRent: string;
  deposit: string;
  maintenanceFee: string;
  noDeposit: boolean;
  noMaintenanceFee: boolean;
  decideLater: boolean;
  contactName: string;
  contactPhone: string;
}

export type FacilityUsage = "available" | "negotiable" | "unavailable";
export type GuestOption =
  "bed" | "desk" | "chair" | "airConditioner" | "wifi" | "wardrobe" | "doorLock" | "none";
export type RegistrationErrors = Partial<Record<keyof RoomRegistrationValues, string>>;

export const registrationSteps = [
  "등록자",
  "장소",
  "집 상세",
  "제공할 방",
  "공용 시설",
  "계약 조건",
  "최종 확인",
];

export const registrationQuestions = [
  ["누가 등록하시나요?"],
  ["집이 어디에 있나요?"],
  ["방과 거주 인원을", "알려주세요."],
  ["몇 개의 방을", "제공하시나요?"],
  ["함께 쓸 수 있는", "시설을 골라주세요."],
  ["월세와 비용을", "알려주세요."],
  ["이름과 연락처를", "알려주세요."],
];

export const guestOptions: ReadonlyArray<{ value: GuestOption; label: string }> = [
  { value: "bed", label: "침대" },
  { value: "desk", label: "책상" },
  { value: "chair", label: "의자" },
  { value: "airConditioner", label: "에어컨" },
  { value: "wifi", label: "와이파이" },
  { value: "wardrobe", label: "옷장" },
  { value: "doorLock", label: "방문 잠금" },
  { value: "none", label: "없음" },
];

export const initialRegistrationValues: RoomRegistrationValues = {
  registrantRelationship: "owner",
  areaName: "",
  apartmentName: "",
  totalRoomCount: 1,
  residentCount: 0,
  offeredRoomCount: 1,
  options: [],
  kitchenUsage: null,
  washingMachineUsage: null,
  bathroomUsage: null,
  monthlyRent: "",
  deposit: "",
  maintenanceFee: "",
  noDeposit: false,
  noMaintenanceFee: false,
  decideLater: false,
  contactName: "",
  contactPhone: "",
};
