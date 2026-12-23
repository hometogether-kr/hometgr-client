import type { MockRoomSourceOptions } from "@/features/preview-rooms";

import { GuestRoomSearch } from "./guest-room-search";

import s from "./web.module.css";
export function GuestHero({ previewOptions }: { previewOptions?: MockRoomSourceOptions }) {
  return (
    <section className={s.hero}>
      <div className={s.scene} aria-hidden="true">
        <div />
      </div>
      <h1>
        더 <b>안전</b>하고 <b>쾌적</b>하게,
        <br />
        <b>아파트</b>에 입주하세요
      </h1>
      <GuestRoomSearch previewOptions={previewOptions} />
    </section>
  );
}
