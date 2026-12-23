import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import type { KakaoMapInstance, KakaoMapsSdk } from "@/shared/lib/kakao-map";

import type { PinGroup } from "../model/pins";

import styles from "./pin.module.css";

interface PinProps {
  maps: KakaoMapsSdk;
  map: KakaoMapInstance;
  pin: PinGroup;
  selected: boolean;
  onPinSelect: (key: string) => void;
  onClearSelection: () => void;
}

export function Pin({ map, maps, pin, selected, onPinSelect, onClearSelection }: PinProps) {
  const [host] = useState(() => document.createElement("div"));
  const button = useRef<HTMLButtonElement>(null);
  const overlay = useRef<InstanceType<KakaoMapsSdk["CustomOverlay"]> | null>(null);
  const { latitude, longitude } = pin.point;
  useLayoutEffect(() => {
    const marker = new maps.CustomOverlay({
      position: new maps.LatLng(latitude, longitude),
      content: host,
      clickable: true,
      xAnchor: 0,
      yAnchor: 0,
    });
    overlay.current = marker;
    marker.setMap(map);
    return () => {
      marker.setMap(null);
      overlay.current = null;
    };
  }, [host, map, maps, latitude, longitude]);
  const priority = selected ? 3 : pin.matched ? 2 : 1;
  useLayoutEffect(() => {
    overlay.current?.setZIndex(priority);
  }, [priority, map, latitude, longitude]);
  const monthly = pin.priceLabel.startsWith("월세 ");
  const [deposit, rent] = pin.priceLabel.slice(3).split("/");
  const hidden = pin.count - pin.roomIds.length;
  const label = [
    pin.priceLabel,
    monthly ? "만원" : "",
    `매물 ${pin.count}개`,
    hidden > 0 ? `${hidden}개 미표시` : "",
    pin.matched ? "" : "조건 밖",
  ]
    .filter(Boolean)
    .join(" ");
  return createPortal(
    <div
      className={styles.pin}
      data-state={selected ? "selected" : pin.matched ? "match" : "outside"}
      onFocus={() => overlay.current?.setZIndex(4)}
      onBlur={() => overlay.current?.setZIndex(priority)}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <button
        ref={button}
        className={styles.price}
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={() => (selected ? onClearSelection() : onPinSelect(pin.key))}
      >
        {monthly && <span className={styles.monthly}>월세</span>}
        <span>
          {monthly ? (
            <>
              {deposit}/<wbr />
              {rent}
            </>
          ) : (
            pin.priceLabel
          )}
        </span>
        {pin.count > 1 && <span className={styles.extra}>외 {pin.count - 1}개</span>}
      </button>
      {selected && (
        <button
          className={styles.close}
          type="button"
          aria-label="위치 선택 해제"
          onClick={(event) => {
            event.stopPropagation();
            button.current?.focus({ preventScroll: true });
            onClearSelection();
          }}
        />
      )}
    </div>,
    host,
  );
}
