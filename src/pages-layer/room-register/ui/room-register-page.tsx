import Image from "next/image";
import Link from "next/link";

import { RoomRegistrationForm } from "@/features/register-room";
import { ROUTES } from "@/shared/config";

import styles from "./room-register-page.module.css";

export function RoomRegisterPage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href={ROUTES.home} aria-label="홈투게더 홈" className={styles.logo}>
          <Image
            src="/images/room-register/brand.svg"
            alt="Home Together"
            width={155}
            height={28}
            unoptimized
            priority
          />
        </Link>
        <span>방 정보 등록</span>
      </header>
      <main className={styles.main}>
        <RoomRegistrationForm />
      </main>
    </div>
  );
}
