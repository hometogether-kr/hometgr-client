"use client";
import { useEffect, useRef, useState } from "react";

import {
  type GenderPreference,
  ROOM_TYPE_LABEL,
  ROOM_TYPE_OPTIONS,
  type RoomMapFilters as Filters,
} from "@/domains/room";
import { Calendar } from "@/shared/ui/calendar";
import { ChipNormal } from "@/shared/ui/chip-normal";
import { Modal } from "@/shared/ui/modal";

import styles from "./filters.module.css";

export interface RoomMapFiltersProps {
  value: Filters;
  onApply: (value: Filters) => void;
  onReset: () => void;
}
const genderLabels: Record<GenderPreference, string> = {
  female: "여성",
  male: "남성",
  any: "성별 무관 매물만",
};
const genders = ["female", "male", "any"] as const;
const titles = { all: "필터", gender: "성별", building: "건물 유형", date: "입주 희망일" };
type Editor = keyof typeof titles;
function clean(draft: Filters): Filters {
  return {
    ...(draft.immediateOnly && { immediateOnly: true }),
    ...(draft.preferredGender && { preferredGender: draft.preferredGender }),
    ...(draft.buildingTypes?.length && {
      buildingTypes: ROOM_TYPE_OPTIONS.map((o) => o.value).filter((type) =>
        draft.buildingTypes?.includes(type),
      ),
    }),
    ...(draft.availableFrom && { availableFrom: draft.availableFrom }),
  };
}
function dateString(day: Date) {
  return [
    day.getFullYear(),
    String(day.getMonth() + 1).padStart(2, "0"),
    String(day.getDate()).padStart(2, "0"),
  ].join("-");
}
function koreaToday() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(new Date());
}
function DateChoice({ value, onChange }: { value?: string; onChange: (value?: string) => void }) {
  const [today, setToday] = useState(koreaToday);
  useEffect(() => {
    function update() {
      setToday(koreaToday());
    }
    const interval = window.setInterval(update, 30000);
    window.addEventListener("focus", update);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", update);
    };
  }, []);
  // DayPicker의 로컬 달력 셀에는 한국 날짜의 연·월·일을 그대로 쓴다.
  const first = new Date(today + "T00:00:00");
  const selected = value ? new Date(value + "T00:00:00") : undefined;
  return (
    <fieldset className="min-w-0">
      <legend className="font-semibold">입주 희망일</legend>
      <Calendar
        mode="single"
        today={first}
        defaultMonth={selected ?? first}
        startMonth={first}
        disabled={{ before: first }}
        selected={selected}
        onSelect={(day) => onChange(day ? dateString(day) : undefined)}
        className="p-0"
      />
    </fieldset>
  );
}
function FiltersEditor({
  editor,
  value,
  onClose,
  onApply,
}: {
  editor: Editor;
  value: Filters;
  onClose: () => void;
  onApply: (value: Filters) => void;
}) {
  const [draft, setDraft] = useState(value);
  const types = draft.buildingTypes ?? [];
  const all = editor === "all";
  return (
    <Modal
      open
      onClose={onClose}
      title={titles[editor]}
      classNames={{
        panel: "gap-4 p-4 md:px-6 md:py-5",
        dialog: all ? "md:w-[492px]" : styles.dropdown,
        overlay: all ? undefined : styles.overlay,
      }}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            className="rounded-xl border border-grayscale-300 px-5 py-3"
            onClick={onClose}
          >
            취소
          </button>
          <button
            type="button"
            className="rounded-xl bg-primary-500 px-6 py-3 font-semibold text-white"
            onClick={() => {
              onApply(clean(draft));
              onClose();
            }}
          >
            적용
          </button>
        </div>
      }
    >
      <div className="flex max-h-[55dvh] flex-col gap-5 overflow-y-auto overscroll-contain p-1">
        {all && (
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              className="size-5 accent-primary-500"
              checked={!!draft.immediateOnly}
              onChange={(e) => setDraft({ ...draft, immediateOnly: e.target.checked })}
            />
            즉시 입주 가능
          </label>
        )}
        {(all || editor === "gender") && (
          <fieldset>
            <legend className={all ? "mb-2 font-semibold" : "sr-only"}>성별</legend>
            <div className="flex flex-wrap gap-2">
              {[undefined, ...genders].map((g) => (
                <ChipNormal
                  key={g ?? "all"}
                  selected={draft.preferredGender === g}
                  onClick={() => setDraft({ ...draft, preferredGender: g })}
                >
                  {g ? genderLabels[g] : "전체"}
                </ChipNormal>
              ))}
            </div>
          </fieldset>
        )}
        {(all || editor === "building") && (
          <fieldset>
            <legend className="mb-2 font-semibold">건물 유형 (복수 선택)</legend>
            <div className="flex flex-wrap gap-2">
              {ROOM_TYPE_OPTIONS.map(({ value: type, label }) => (
                <ChipNormal
                  key={type}
                  selected={types.includes(type)}
                  onClick={() =>
                    setDraft({
                      ...draft,
                      buildingTypes: types.includes(type)
                        ? types.filter((t) => t !== type)
                        : [...types, type],
                    })
                  }
                >
                  {label}
                </ChipNormal>
              ))}
            </div>
          </fieldset>
        )}
        {(all || editor === "date") && (
          <DateChoice
            value={draft.availableFrom}
            onChange={(availableFrom) => setDraft({ ...draft, availableFrom })}
          />
        )}
      </div>
    </Modal>
  );
}

export function RoomMapFilters({ value, onApply, onReset }: RoomMapFiltersProps) {
  const [editor, setEditor] = useState<Editor | null>(null);
  const [back, setBack] = useState(false);
  const [more, setMore] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  const types = value.buildingTypes ?? [];
  const summary = {
    gender: value.preferredGender ? genderLabels[value.preferredGender] : "",
    building: types.length
      ? ROOM_TYPE_LABEL[types[0]] + (types.length > 1 ? " 외 " + (types.length - 1) + "개" : "")
      : "",
    date: value.availableFrom?.replaceAll("-", ".") ?? "",
  };
  const active = !!(value.immediateOnly || summary.gender || summary.building || summary.date);
  useEffect(() => {
    const element = strip.current;
    if (!element) return;
    function update() {
      if (!element) return;
      setBack(element.scrollLeft > 1);
      setMore(element.scrollLeft + element.clientWidth < element.scrollWidth - 1);
    }
    const observer = new ResizeObserver(update);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    element.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, []);
  function close() {
    setEditor(null);
  }
  return (
    <div className="relative flex w-full min-w-0 items-center gap-2 sm:gap-4">
      <div className="flex shrink-0 gap-2">
        <button type="button" className={styles.chip + " " + styles.reset} onClick={onReset}>
          초기화
        </button>
        <button
          type="button"
          className={styles.chip}
          data-active={active}
          aria-haspopup="dialog"
          onClick={() => setEditor("all")}
        >
          필터
        </button>
      </div>
      <span className={styles.divider} />
      <div className="relative min-w-0 flex-1">
        <div ref={strip} className="[scrollbar-width:none] overflow-x-auto">
          <div className="flex w-max gap-2">
            <button
              type="button"
              className={styles.chip}
              aria-pressed={!!value.immediateOnly}
              data-active={!!value.immediateOnly}
              onClick={() => onApply(clean({ ...value, immediateOnly: !value.immediateOnly }))}
            >
              즉시 입주 가능
            </button>
            {(["gender", "building", "date"] as const).map((key) => (
              <button
                type="button"
                key={key}
                aria-haspopup="dialog"
                aria-expanded={editor === key}
                aria-label={summary[key] ? titles[key] + " " + summary[key] : titles[key]}
                className={styles.chip + " " + styles.down}
                data-active={!!summary[key]}
                onClick={() => setEditor(key)}
              >
                {summary[key] || titles[key]}
              </button>
            ))}
          </div>
        </div>
        {back && (
          <button
            type="button"
            aria-label="필터 왼쪽으로 스크롤"
            className={styles.left}
            onClick={() => strip.current?.scrollTo({ left: 0, behavior: "smooth" })}
          />
        )}
        {more && (
          <button
            type="button"
            aria-label="필터 오른쪽으로 스크롤"
            className={styles.right}
            onClick={() =>
              strip.current?.scrollBy({
                left: Math.max(80, strip.current.clientWidth - 40),
                behavior: "smooth",
              })
            }
          />
        )}
      </div>
      {editor && <FiltersEditor editor={editor} value={value} onApply={onApply} onClose={close} />}
    </div>
  );
}
