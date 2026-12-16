// 공개 매물 사진 육안 검수 (2026-12-16). 공간 태그가 없는 응답에 한해
// 확인한 매물·사진 ID 쌍만 관리한다. URL이나 사진 위치는 저장하지 않는다.
type Spaces = Partial<Record<"privateRoom" | "living" | "kitchen" | "bathroom", string>>;
const verified: Record<string, Spaces> = {
  "56329a43-33e9-468e-96db-bf0a9e41e72e": {
    living: "ec32a8b6-c5ab-407c-a932-b6f0f407540d",
    privateRoom: "13a75ef9-3b5a-43fa-9bbc-429842122210",
    kitchen: "8c599ffd-4af2-46a2-b3aa-06e25ff1b56c",
    bathroom: "30746a46-cec9-44e3-a89c-d83c51996cb9",
  },
  "c854d4ba-e2d8-4569-b7a3-bccce1b4127e": {
    privateRoom: "5bb1c4c8-10fc-47f9-b650-dce142924e7c",
    bathroom: "5f8f98b8-5a36-4baf-befb-4b00fc61b07d",
  },
  "02f7f90c-9078-4cd4-b766-ca64998f80cc": {
    living: "fcf35fa1-45b1-412f-a5cb-fb6e762b4a68",
    privateRoom: "6af910f3-707b-4db6-b91c-6735209ba8e0",
    kitchen: "717046da-1f11-4fae-8ffc-c192967ce330",
    bathroom: "a10a008f-8fb4-4171-a5fe-1d07b4192364",
  },
  "0eda3645-40b7-4f5b-9b30-6fdff1c3ed83": {
    living: "a5ce6942-4e38-4d35-9a57-91f4bbce4afb",
    privateRoom: "716de883-ce89-460f-891f-8c775cd2faac",
    bathroom: "718c0202-a43e-429c-9460-50a5de025790",
  },
  "8ae33209-4e39-4f03-921d-798b195c29ef": {
    living: "611f2cf0-c305-42ad-a25b-c5aad4c71a53",
    privateRoom: "3b1f0b5d-53ae-4664-84f5-2a6390f48284",
  },
  "f814838e-08d0-4c2d-9704-0a8c54832c05": {
    living: "64c02d5d-a86a-4206-8818-596eaebe58de",
    kitchen: "b0a5942a-185b-453b-882d-b2ccac49e51e",
  },
  "f08dd894-6684-4d0a-aa86-670c912678f1": {
    privateRoom: "b2bb237e-17ea-48cc-9217-8e33aa3f0f8a",
  },
  "85a26c3f-8e56-47a3-874b-784fb0784a77": {
    living: "63290980-2650-461a-9760-8bd542588f6e",
    privateRoom: "49cff01b-235f-4d90-bf24-5d334f464a22",
    kitchen: "6571378d-b8a2-4d14-b1f2-d9ab4bb82ea8",
    bathroom: "573d4843-cf61-468f-9c48-bcb7f23067b5",
  },
  "03318cf6-1985-4f79-8230-5c6ddd741895": {
    living: "9fa26341-2763-4d19-bcb6-33cfb4fe35ee",
    privateRoom: "bfc5ac49-77f2-4d53-b8d3-d491beedf370",
    kitchen: "1103ab1b-3aec-4b1b-9ddb-64058c8bb3cb",
    bathroom: "c957b1b9-5a15-4879-bb2d-fcbddafc38ef",
  },
  "5df91c58-04fd-479f-b3a3-2d55af0132bc": {
    privateRoom: "0762bcbe-c29b-49af-8f71-b6df615c9ad5",
    kitchen: "4d92eaa3-f26a-409d-be65-5fb79699c9e2",
    bathroom: "5cf28b6b-3c5a-4043-a6ca-c800b8c6b183",
  },
  "878fe180-23ec-49ee-8de6-5ff1aa3f4912": {
    living: "fc38c69e-aed4-49f1-8a12-570532d4a860",
    privateRoom: "7ae26a06-135e-4e1e-b085-631ffcf7ffaa",
    kitchen: "ba6e843c-71d3-44c4-a84d-f839130a6794",
    bathroom: "0c1e426b-8d83-4624-94a4-8ee67fca95d5",
  },
  "d101ced5-17f8-4deb-8666-6c54123c4087": {
    living: "7f88a23b-3204-4ce5-89dd-ee20d3e1ed54",
    privateRoom: "39b7d524-bb05-4fd9-8467-fd4129d41054",
    kitchen: "fde4add9-a355-4969-bb31-ba9dc55979e1",
    bathroom: "6c5df2ee-d7ad-4972-a8f4-565da0aae245",
  },
  "07de4922-1f3f-4c82-8b5d-d2505bcb3c85": {
    living: "f5dfd36d-796b-4abd-b0e6-ad5c85918f03",
    privateRoom: "e937a7ba-4050-4a9c-86ff-85aaac3a11dc",
  },
  "e6cd21b7-35a0-48e7-b8b1-21de1f54ca4c": {
    living: "1e52697c-0280-41b9-85d1-3def5c3a7574",
    privateRoom: "206dff01-9776-49c2-a646-7df41607ff99",
    kitchen: "f796f7bf-b34b-44b4-8131-b481959ef28f",
    bathroom: "fab00fef-3664-4646-a96c-68af768e64c8",
  },
  "26b49a89-6dde-42a6-a69a-4e82b136fe6d": {
    living: "53aa57d5-56f7-4628-9e8c-b6371c754e51",
    privateRoom: "acc46b9f-a26d-4c67-8529-2e12e8ff069b",
    bathroom: "0b289048-fc18-42ea-8039-4755a7a42162",
  },
  "a65793de-53c3-41ab-9b03-7ba005ea5ba2": {
    living: "24f4c86b-5049-449d-9524-db1d6d1a5432",
    privateRoom: "83a4ebce-8c13-4043-b094-cdce79db713f",
    bathroom: "1e870920-44e4-4ecd-8068-047aac11dee7",
  },
  "fa8a01a3-039c-4752-8e3c-b1b770eaf908": {
    living: "60af098d-29ca-4b79-80f3-92a5ac8672df",
    privateRoom: "5a9adfa8-23c2-4b37-a238-3b19b0c0b2d3",
    bathroom: "c82623c9-bddb-4612-ae09-b2613afdfa45",
  },
  "c315bf13-10c9-4735-9171-a44f4ad1e78d": {
    living: "088d08ea-0099-4091-985f-577810a133b5",
    privateRoom: "175172e4-4cd0-487f-a105-3899ed2ddb5d",
    bathroom: "6120da35-0d85-496d-8177-d4c351ae7098",
  },
  "c0ac2602-d7c7-49e6-8542-180fc1aa3993": {
    living: "d99c3f56-90ad-4b63-9f6e-072ea6fbc198",
    privateRoom: "00820185-70bc-430b-912c-a4fe10212c5f",
    bathroom: "05423191-d033-4fc3-8922-9598e0a7780e",
  },
  "26caeecd-3825-4525-8ca4-e0eba0760e5d": {
    living: "483c8c38-6e94-4200-9831-8c10f8435c5a",
    privateRoom: "ac2ca0c6-aa2c-4a0c-93f9-e6654c8ae0c4",
    bathroom: "34781344-5ad2-41ed-82d4-b346a965b270",
  },
  "ed91f2b9-32ca-4eb0-9ba8-c095b4d78502": {
    living: "4753671c-61ea-45e2-8999-edf9374fa2a7",
    privateRoom: "566682a0-8879-4449-860b-2fa8ce349676",
    bathroom: "ae8e5191-a738-4338-95f4-d4b34f01f6fa",
  },
  "0a42e7a9-8f01-4dde-9179-4b5bf29a8ffa": {
    privateRoom: "a7baf5e1-f3fe-4d38-b153-49b169721c85",
    kitchen: "3c72c6bd-ee8b-4144-8c8b-edf22ba0ee9a",
    bathroom: "bb729165-c3fd-49bf-be70-b6b7bf9485be",
  },
  "a21f8315-5638-42cf-bfbc-f841d1841808": {
    living: "c0585f0c-ab30-4de4-bfb8-0c030b312006",
    privateRoom: "6112020d-aaf9-4386-afb2-30d0322afe56",
  },
  "dea0f390-ab4f-44d9-93f5-4e436b594402": {
    living: "bcf98d53-e54d-4ba1-940a-48da075376a4",
    privateRoom: "f9ee7b5a-5f94-4e74-b3dc-64125d2d0817",
  },
  "8d11575a-d26c-4905-81dd-ae9a75047f49": {
    living: "8c599030-56f8-4938-b34a-44c92a38d485",
    privateRoom: "5d250df7-a06a-4da5-a992-91c32e7885d8",
    bathroom: "eabbc7b9-5cde-4769-b4e8-424266a2a5c2",
  },
};

export function livingRoomCover(roomId: string, media: readonly { id: string; readUrl: string }[]) {
  const id = verified[roomId]?.living;
  return id ? media.find((item) => item.id === id)?.readUrl || null : null;
}

// 현재 권한으로 받은 상세 사진 안에서만 정렬한다. 원본은 그대로 둔다.
export function orderDetailPhotos<T extends { id: string }>(roomId: string, photos: T[]): T[] {
  const spaces = verified[roomId];
  if (!spaces) return photos;
  const order = [spaces.privateRoom, spaces.living, spaces.kitchen, spaces.bathroom];
  const rank = (id: string) => {
    const n = order.indexOf(id);
    return n < 0 ? order.length : n;
  };
  return [...photos].sort((a, b) => rank(a.id) - rank(b.id));
}
