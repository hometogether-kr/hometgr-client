import { type LeaseInput } from "@/domains/online-lease";

export const spaceLabels = {
  entrance: "현관",
  living_room: "거실",
  kitchen: "주방",
  bathroom: "화장실",
  laundry_space: "세탁 공간",
} as const;
export type Space = keyof typeof spaceLabels;
export type EditStep = "house" | "rooms" | "host" | "bank";
export const editSteps: EditStep[] = ["house", "rooms", "host", "bank"];
export function formFrom(input: LeaseInput) {
  return {
    address: input.address ?? "",
    detail: "",
    combinedAddress: !!input.address,
    roomCount: input.rentedRoomCount ?? 1,
    roomDescription: input.rentedRoomDescription ?? "",
    spaces: (input.sharedSpaces ?? []).filter((v): v is Space => v !== "other"),
    washer: input.facilities?.includes("washer") ?? false,
    other: !!(input.otherSharedSpace || input.otherFacility),
    otherText: [input.otherSharedSpace, input.otherFacility].filter(Boolean).join(", "),
    hostName: input.hostName ?? "",
    hostAddress: input.hostAddress ?? "",
    birth: (input.hostBirthDate ?? "").replaceAll("-", ""),
    phone: input.contactPhone ?? "",
    bank: input.bankName ?? "",
    account: input.accountNumber ?? "",
    holder: input.accountHolder ?? "",
  };
}
export type LeaseForm = ReturnType<typeof formFrom>;
export function firstStep(input: LeaseInput): EditStep {
  if (!input.address) return "house";
  if (
    !input.rentedRoomCount ||
    !input.rentedRoomDescription ||
    !input.sharedSpaces ||
    !input.facilities
  )
    return "rooms";
  if (!input.hostName || !input.hostAddress || !input.hostBirthDate || !input.contactPhone)
    return "host";
  return "bank";
}
export const addressOf = (form: LeaseForm) =>
  [form.address.trim(), form.detail.trim()].filter(Boolean).join(" ");
function birthDate(value: string) {
  if (!/^\d{8}$/.test(value)) return "";
  const date = value.slice(0, 4) + "-" + value.slice(4, 6) + "-" + value.slice(6);
  const parsed = new Date(date);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) return "";
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return date <= today ? date : "";
}
export class FormIssue extends Error {
  constructor(
    readonly field: keyof LeaseForm,
    message: string,
  ) {
    super(message);
  }
}
function requireField(value: string, key: keyof LeaseForm, label: string, max = 100) {
  const trimmed = value.trim();
  if (!trimmed) throw new FormIssue(key, label + " 입력해 주세요.");
  if (trimmed.length > max) throw new FormIssue(key, String(max) + "자 이내로 입력해 주세요.");
  return trimmed;
}
export function stageInput(step: EditStep, form: LeaseForm, saved: LeaseInput): LeaseInput {
  if (step === "house") {
    requireField(form.address, "address", "주택 주소를", 1000);
    if (!form.combinedAddress) requireField(form.detail, "detail", "상세주소를", 1000);
    return { address: requireField(addressOf(form), "address", "주택 주소를", 1000) };
  }
  if (step === "rooms") {
    const patch: LeaseInput = {
      rentedRoomCount: form.roomCount,
      rentedRoomDescription: requireField(
        form.roomDescription,
        "roomDescription",
        "방 위치·특징을",
        1000,
      ),
      sharedSpaces: [...form.spaces],
      facilities: form.washer ? ["washer"] : [],
    };
    if (form.other) {
      const original = formFrom(saved);
      if (original.other && form.otherText === original.otherText) {
        if (saved.otherSharedSpace) {
          patch.sharedSpaces?.push("other");
          patch.otherSharedSpace = saved.otherSharedSpace;
        }
        if (saved.otherFacility) {
          patch.facilities?.push("other");
          patch.otherFacility = saved.otherFacility;
        }
      } else {
        patch.sharedSpaces?.push("other");
        patch.otherSharedSpace = requireField(form.otherText, "otherText", "기타 내용을");
      }
    }
    return patch;
  }
  if (step === "host") {
    const hostName = requireField(form.hostName, "hostName", "성명을"),
      hostAddress = requireField(form.hostAddress, "hostAddress", "집주인 주소를", 1000);
    const hostBirthDate = birthDate(form.birth);
    if (!hostBirthDate) throw new FormIssue("birth", "생년월일을 실제 날짜 8자리로 입력해 주세요.");
    const contactPhone = form.phone.replaceAll("-", "").trim();
    if (!/^010\d{8}$/.test(contactPhone))
      throw new FormIssue("phone", "010으로 시작하는 휴대폰 번호 11자리를 입력해 주세요.");
    return { hostName, hostAddress, hostBirthDate, contactPhone };
  }
  const bankName = requireField(form.bank, "bank", "은행을"),
    accountNumber = form.account.replaceAll("-", "").trim();
  if (!/^\d{6,30}$/.test(accountNumber))
    throw new FormIssue("account", "계좌번호를 숫자 6~30자리로 입력해 주세요.");
  return {
    bankName,
    accountNumber,
    accountHolder: requireField(form.holder, "holder", "예금주를"),
  };
}
export function sharedNames(input: LeaseInput) {
  return (
    [
      ...(input.sharedSpaces ?? []).map((x) =>
        x === "other" ? input.otherSharedSpace : spaceLabels[x],
      ),
      ...(input.facilities ?? []).map((x) => (x === "washer" ? "세탁기" : input.otherFacility)),
    ]
      .filter(Boolean)
      .join("·") || "없음"
  );
}
