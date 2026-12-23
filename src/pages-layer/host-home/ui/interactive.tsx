"use client";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useState } from "react";

import { fetchRooms, RoomCard, roomQueryKeys } from "@/domains/room";
import { ROUTES } from "@/shared/config";

import { HOST_FAQ } from "../model/faq-content";

import s from "./web.module.css";

export function Film({ news = false }: { news?: boolean }) {
  const [playing, play] = useState(false);
  const title = news ? "MBC 뉴스에 나온 홈투게더 이야기" : "과정 살펴보기";
  return (
    <section className={s.film}>
      <h2>{title}</h2>
      {news && <p>MBC 뉴스데스크 · 2026. 9. 12.</p>}
      {playing ? (
        <iframe
          title={title}
          src={
            "https://www.youtube-nocookie.com/embed/" +
            (news ? "DdCxyz9kNs4" : "_G0tr0arqRY") +
            "?autoplay=1&playsinline=1"
          }
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button aria-label={title + " 재생"} onClick={() => play(true)}>
          <Image
            fill
            sizes="(max-width:840px) 90vw,800px"
            src={"/images/host-web/" + (news ? "news" : "process") + ".png"}
            alt=""
          />
          <span>▶</span>
        </button>
      )}
    </section>
  );
}

export function Arrows({ move, label }: { move: (delta: number) => void; label: string }) {
  return (
    <div className={s.arrows}>
      {[-1, 1].map((d) => (
        <button key={d} aria-label={(d < 0 ? "이전 " : "다음 ") + label} onClick={() => move(d)}>
          <Image
            alt=""
            width={22}
            height={22}
            className={d < 0 ? "rotate-90" : "-rotate-90"}
            src={d < 0 ? "/images/host-web/previous.svg" : "/images/host-web/next.svg"}
          />
        </button>
      ))}
    </div>
  );
}

export function Examples() {
  const [offset, setOffset] = useState(0);
  const query = useQuery({
    queryKey: roomQueryKeys.home(),
    queryFn: ({ signal }) => fetchRooms({ page: 1 }, signal),
  });
  const rooms = query.data?.rooms.slice(0, 6) ?? [];
  const count = rooms.length;
  const start = count ? offset % count : 0;
  return (
    <section className={s.wrap}>
      <div className={s.row}>
        <h2>다른 집주인은 이렇게 올렸어요</h2>
        {count > 1 && (
          <Arrows label="매물" move={(d) => setOffset((o) => (o + d + count) % count)} />
        )}
      </div>
      {query.isPending ? (
        <p role="status">매물을 불러오고 있어요.</p>
      ) : query.isError ? (
        <button onClick={() => void query.refetch()}>매물을 불러오지 못했어요. 다시 시도</button>
      ) : !count ? (
        <p>현재 공개된 매물이 없어요.</p>
      ) : (
        <ul className={s.rooms} aria-live="polite">
          {[...rooms.slice(start), ...rooms.slice(0, start)].map((room) => (
            <RoomCard key={room.id} room={room} href={ROUTES.rooms + "/" + room.id} />
          ))}
        </ul>
      )}
    </section>
  );
}

export function Questions() {
  const [all, show] = useState(false);
  const [open, select] = useState<number | null>(3);
  return (
    <section id="host-faq" className={s.wrap}>
      <div className={s.row}>
        <h2>자주 묻는 질문</h2>
        <button aria-expanded={all} onClick={() => show(!all)}>
          {all ? "접기" : "질문 " + HOST_FAQ.length + "개 전체 보기 ›"}
        </button>
      </div>
      {(all ? HOST_FAQ : HOST_FAQ.filter((q) => [3, 7, 13, 18].includes(q.id))).map((q) => (
        <article key={q.id} className={s.faq}>
          <h3>
            <button
              aria-expanded={open === q.id}
              onClick={() => select(open === q.id ? null : q.id)}
            >
              <strong>Q</strong>
              {q.question}
              <span>{open === q.id ? "⌃" : "⌄"}</span>
            </button>
          </h3>
          {open === q.id && (
            <div>
              <b>{q.summary}</b>
              <p>{q.detail}</p>
            </div>
          )}
        </article>
      ))}
      {all && (
        <p className="mt-6">개별 과세·신고 여부는 국세청 또는 세무전문가에게 확인해 주세요.</p>
      )}
    </section>
  );
}
