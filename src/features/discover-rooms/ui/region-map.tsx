"use client";
import { useEffect, useRef, useState } from "react";

import areas from "../model/districts.json";
import { regionPoint } from "../model/places";
import type { Bounds, Result, Search } from "../model/search";
import { statuses } from "./room";

import s from "./search.module.css";
function xy({ longitude, latitude }: { longitude: number; latitude: number }) {
  return { x: (longitude - 126.7) * 7900, y: (37.75 - latitude) * 10000 };
}
function project(q: Search, rooms: Result[]) {
  const points = rooms.flatMap(({ room }) => {
    const p = regionPoint(room.neighborhood);
    return p ? [xy(p)] : [];
  });
  const destination = q.place && regionPoint(q.place.district);
  if (destination) points.push(xy(destination));
  if (!points.length) return { x: 2200, y: 1900, span: 4900 };
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
    span: Math.max(
      720,
      (Math.max(...xs) - Math.min(...xs)) * 1.55,
      (Math.max(...ys) - Math.min(...ys)) * 1.65,
    ),
  };
}
export type Camera = ReturnType<typeof project>;
export function RegionMap({
  query,
  rooms,
  onSelect,
  onSearch,
  camera,
  setCamera,
}: {
  query: Search;
  rooms: Result[];
  onSelect: (id: string) => void;
  onSearch: (area: Bounds) => void;
  camera?: Camera;
  setCamera: (view: Camera) => void;
}) {
  const map = useRef<HTMLDivElement>(null);
  const [box, measure] = useState({ width: 640, height: 530 });
  useEffect(() => {
    const node = map.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width && entry.contentRect.height)
        measure({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const grouped = new Map<string, Result[]>();
  for (const result of rooms) {
    const name = result.room.neighborhood;
    if (regionPoint(name)) grouped.set(name, [...(grouped.get(name) ?? []), result]);
  }
  const drag = useRef<{ x: number; y: number; start: Camera } | null>(null);
  const view = camera ?? project(query, rooms);
  const scale = Math.min(box.width, box.height) / view.span,
    width = box.width / scale,
    height = box.height / scale;
  const left = view.x - width / 2,
    top = view.y - height / 2;
  function move(x: number, y: number) {
    setCamera({
      ...view,
      x: Math.min(4660, Math.max(300, x)),
      y: Math.min(2960, Math.max(600, y)),
    });
  }
  function zoom(factor: number) {
    setCamera({ ...view, span: Math.min(5200, Math.max(330, view.span * factor)) });
  }
  function apply() {
    const round = (v: number) => +v.toFixed(6);
    onSearch([
      round(37.75 - (top + height) / 10000),
      round(126.7 + left / 7900),
      round(37.75 - top / 10000),
      round(126.7 + (left + width) / 7900),
    ]);
  }
  return (
    <div
      className={s.map}
      ref={map}
      role="region"
      aria-label="서울 공개 지역 지도"
      tabIndex={0}
      onKeyDown={(e) => {
        const keys: Record<string, number[]> = {
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
        };
        if (keys[e.key]) {
          e.preventDefault();
          const [dx, dy] = keys[e.key];
          move(view.x + width * dx * 0.1, view.y + height * dy * 0.1);
        }
      }}
      onPointerDown={(e) => {
        if ((e.target as Element).closest("button,a")) return;
        drag.current = { x: e.clientX, y: e.clientY, start: view };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (d) move(d.start.x - (e.clientX - d.x) / scale, d.start.y - (e.clientY - d.y) / scale);
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={[left, top, width, height].join(" ")}
        aria-hidden="true"
      >
        {areas.map((a) => (
          <path
            key={a.name}
            d={a.d}
            stroke="white"
            strokeWidth={3 / scale}
            fill={query.place?.district === a.name ? "#dfecff" : "#eef2f7"}
          />
        ))}
        {areas.map((a) => {
          const pos = regionPoint(a.name);
          if (!pos) return null;
          const { x, y } = xy(pos);
          return (
            <text key={a.name} x={x} y={y} textAnchor="middle" fontSize={13 / scale} fill="#607084">
              {a.name}
            </text>
          );
        })}
        {query.area && (
          <rect
            x={(query.area[1] - 126.7) * 7900}
            y={(37.75 - query.area[2]) * 10000}
            width={(query.area[3] - query.area[1]) * 7900}
            height={(query.area[2] - query.area[0]) * 10000}
            fill="none"
            stroke="#1C6BE3"
            strokeDasharray={6 / scale}
            strokeWidth={2 / scale}
          />
        )}
      </svg>
      {[...grouped].map(([name, rows]) => {
        const current = rows.findIndex((r) => r.room.id === query.selected);
        const item = rows[Math.max(0, current)];
        const point = regionPoint(name);
        if (!point) return null;
        const { x, y } = xy(point);
        return (
          <button
            key={name}
            className={s.pin}
            style={{ left: (x - left) * scale, top: (y - top) * scale }}
            data-state={item.room.availability}
            aria-pressed={current !== -1}
            data-out={!!(item.different.length || item.unknown.length)}
            onClick={() => onSelect(rows[(current + 1) % rows.length].room.id)}
          >
            {name.split(" ").at(-1)}{" "}
            {rows.length > 1
              ? current < 0
                ? rows.length + "개"
                : current + 1 + "/" + rows.length
              : ""}
            <br />
            {statuses[item.room.availability]}
          </button>
        );
      })}
      <div className={s.tools}>
        <button aria-label="확대" onClick={() => zoom(0.72)}>
          ＋
        </button>
        <button aria-label="축소" onClick={() => zoom(1.4)}>
          −
        </button>
        <button aria-label="전체 핀 보기" onClick={() => setCamera(project(query, rooms))}>
          전체
        </button>
      </div>
      <button className={s.again} onClick={apply}>
        이 지역에서 다시 찾기
      </button>
      <a
        className={s.source}
        href="/images/guest-life/map-notice.txt"
        target="_blank"
        rel="noreferrer"
      >
        서울 구·동 중심 기준 · JUSO 2015
      </a>
    </div>
  );
}
