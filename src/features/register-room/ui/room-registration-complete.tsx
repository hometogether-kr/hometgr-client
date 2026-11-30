import Image from "next/image";
import Link from "next/link";
import type { RefObject } from "react";

import { ROUTES } from "@/shared/config";

import styles from "./room-registration.module.css";

interface RoomRegistrationCompleteProps {
  titleRef: RefObject<HTMLHeadingElement | null>;
}

export function RoomRegistrationComplete({ titleRef }: RoomRegistrationCompleteProps) {
  return (
    <section className={styles.completion} aria-labelledby="registration-complete-title">
      <div className={styles.successIcon}>
        <Image src="/images/room-register/success.svg" alt="" width={40} height={40} unoptimized />
      </div>
      <h1 id="registration-complete-title" tabIndex={-1} ref={titleRef} className={styles.question}>
        <span>방 정보가</span>
        <span> 등록되었어요.</span>
      </h1>
      <div className={styles.channelBox}>
        <a
          className={styles.channelLink}
          href="https://pf.kakao.com/_BKlhX/chat"
          target="_blank"
          rel="noopener noreferrer"
        >
          카카오 채널로 문의하기
        </a>
      </div>
      <hr className={styles.divider} />
      <a className={styles.kakaoStart} href={`${ROUTES.auth.kakaoStart}?mode=host`}>
        <Image src="/images/room-register/kakao.svg" alt="" width={22} height={22} unoptimized />
        <span>카카오로 홈투게더 시작하기</span>
      </a>
      <Link href={ROUTES.intro.host} className={styles.later}>
        나중에 할게요
      </Link>
    </section>
  );
}
