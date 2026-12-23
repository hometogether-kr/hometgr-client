import { ROUTES } from "@/shared/config";

import s from "./web.module.css";
export function RentLink({ hero = false }: { hero?: boolean }) {
  return (
    <a
      className={s.button}
      href={ROUTES.rentDiagnosis(1)}
      target="_blank"
      rel="noopener noreferrer"
    >
      <span>
        <small className={hero ? "inline text-[1em] font-bold" : "block"}>회원가입 없이 </small>우리
        집 빈 방 월세 알아보기
      </span>{" "}
      ›
    </a>
  );
}
