import Image from "next/image";
import Link from "next/link";

import { hostExamples, reviewAnswers, reviewPath } from "../model/host-examples";

import s from "./profiles.module.css";

export function ProfileIcon({ name }: { name: string }) {
  return (
    <span
      className={s.icon}
      aria-hidden="true"
      style={{ maskImage: `url(/images/guest-web/profile-${name}.svg)` }}
    />
  );
}

export function HostCard({ index, onNext }: { index: number; onNext?: () => void }) {
  const host = hostExamples[index];
  const answers = onNext ? host.answers : reviewAnswers;
  const photo = (
    <Image
      src={`/images/guest-web/profile-${host.photo}.webp`}
      alt={`${host.name} 집주인 예시 사진`}
      fill
      sizes="(max-width: 743px) 90vw, 248px"
    />
  );
  const rating = (
    <span className={s.rating}>
      <ProfileIcon name="star" />
      {index === 0 ? "4.5" : "0"}
      {onNext && <small>({index === 0 ? 4 : 0})</small>}
    </span>
  );
  return (
    <article className={s.card}>
      {onNext ? (
        <button
          type="button"
          className={s.photo}
          onClick={onNext}
          aria-label={`${host.name} 사진, 다음 집주인 보기`}
        >
          {photo}
          <span>프로필 예시</span>
        </button>
      ) : (
        <div className={s.photo}>{photo}</div>
      )}
      <div className={s.content}>
        <div className={s.heading}>
          <div className={s.meta}>
            <span>
              호스팅 경력 <strong>{host.years}</strong>
            </span>
            {!onNext ? (
              <span>평균 평점 {rating}</span>
            ) : index === 0 ? (
              <Link href={reviewPath}>
                {rating}
                <span>
                  리뷰 보기
                  <ProfileIcon name="chevron_right" />
                </span>
              </Link>
            ) : (
              rating
            )}
          </div>
          <h3>
            {onNext ? "집주인 " : "호스트 : "}
            {host.name}
          </h3>
        </div>
        {["안녕하세요", "방을 내놓은 이유", "평소 생활", "함께 지내고 싶은 분"].map((title, i) => (
          <div key={title}>
            <h4>
              <ProfileIcon name={[host.icon, "home", "wb_sunny", "people"][i]} />
              {title}
            </h4>
            <p>{answers[i]}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
