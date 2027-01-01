import Link from "next/link";

import { Icon } from "@/shared/ui/icons";
import { SiteLayout } from "@/widgets/site-layout";

import {
  getLegalView,
  type LegalArea,
  legalEffectiveDate,
  type LegalQuery,
  legalUrls,
} from "../model/legal-view";
import { collectionDocument, genderDocument } from "./consents";
import type { LegalDocument } from "./document";
import { privacyDocument } from "./privacy";
import { ScannedDocument } from "./scanned-document";
import { serviceDocument } from "./service";

import styles from "./legal.module.css";

const documents = {
  service: serviceDocument,
  privacy: privacyDocument,
  collection: collectionDocument,
  gender: genderDocument,
  previousService: { document: "service", title: "이전 서비스 이용약관" },
  previousPrivacy: { document: "privacy", title: "이전 개인정보 처리방침" },
  marketing: { document: "marketing", title: "마케팅 정보 수신 및 개인정보 수집·이용 동의" },
  location: { document: "location", title: "위치기반 서비스 이용약관" },
} as const;

type View = keyof typeof legalUrls;

export function getLegalTitle(area: LegalArea, query: LegalQuery) {
  return documents[getLegalView(area, query)].title;
}

interface LegalPageProps {
  area: LegalArea;
  query: LegalQuery;
}

const documentLinks = {
  service: [
    { view: "service", label: "서비스 이용약관" },
    { view: "previousService", label: "이전 이용약관" },
    { view: "location", label: "위치기반 서비스 이용약관" },
  ],
  privacy: [
    { view: "privacy", label: "개인정보 처리방침" },
    { view: "collection", label: "회원가입 정보 수집·이용 (필수)" },
    { view: "gender", label: "성별 수집·이용 (선택)" },
    { view: "previousPrivacy", label: "이전 개인정보 처리방침" },
    { view: "marketing", label: "마케팅 정보 수신 동의" },
  ],
} satisfies Record<LegalArea, { view: View; label: string }[]>;

function DocumentMenu({ area, view }: { area: LegalArea; view: View }) {
  const selected = documents[view];
  const sections = "sections" in selected ? selected.sections : [];
  const [current, ...related] = documentLinks[area];
  return (
    <>
      <nav aria-label="문서 목록" className={styles.links}>
        {[
          { label: "현행 문서", entries: [current] },
          { label: "관련 문서", entries: related },
        ].map((group) => (
          <div key={group.label}>
            <p>{group.label}</p>
            {group.entries.map((entry) => (
              <Link
                key={entry.view}
                href={legalUrls[entry.view]}
                aria-current={view === entry.view ? "page" : undefined}
                prefetch={false}
              >
                {entry.label}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      {sections.length > 0 && (
        <nav aria-label="조문 목차" className={styles.contents}>
          <p>목차</p>
          {sections.map(({ id, title }) => (
            <a key={id} href={`#${id}`}>
              {title}
            </a>
          ))}
        </nav>
      )}
    </>
  );
}

const relatedLinks = {
  service: { label: "이전 약관 보기", href: legalUrls.previousService },
  privacy: { label: "이전 방침 보기", href: legalUrls.previousPrivacy },
  previousService: { label: "현행 약관 보기", href: legalUrls.service },
  previousPrivacy: { label: "현행 방침 보기", href: legalUrls.privacy },
  collection: { label: "처리방침 보기", href: legalUrls.privacy },
  gender: { label: "처리방침 보기", href: legalUrls.privacy },
  location: { label: "이용약관 보기", href: legalUrls.service },
  marketing: { label: "처리방침 보기", href: legalUrls.privacy },
};

function RelatedDocumentLink({ view }: { view: View }) {
  const { label, href } = relatedLinks[view];
  return (
    <Link href={href}>
      {label}
      <Icon name="arrow_forward" size={18} />
    </Link>
  );
}

function DocumentContent({ document }: { document: LegalDocument }) {
  return (
    <div className={styles.copy}>
      <div className={document.sections.length ? styles.intro : undefined}>{document.intro}</div>
      {document.sections.map(({ id, title, body }) => (
        <section key={id}>
          <h2 id={id} tabIndex={-1}>
            {title}
          </h2>
          {body}
        </section>
      ))}
      <address>
        <strong>홈투게더 운영사 · 주식회사 핀타(Pinta Inc.)</strong>
        <br />
        대표자 김현수 · 사업자등록번호 481-87-04211
        <br />
        인천광역시 연수구 갯벌로 12, 511호(송도동, 미추홀타워 별관A동)
        <br />
        <a href="mailto:contact@hometogether.kr">contact@hometogether.kr</a>
        {" · "}
        <a href="tel:01045879428">010-4587-9428</a> · 평일 10시~18시
      </address>
    </div>
  );
}

export function LegalPage({ area, query }: LegalPageProps) {
  const view = getLegalView(area, query);
  const selected = documents[view];
  const menu = <DocumentMenu area={area} view={view} />;

  return (
    <SiteLayout background="white">
      <div className={styles.page} id="document-top">
        <nav aria-label="약관 분류" className={styles.tabs}>
          <Link href={legalUrls.service} aria-current={area === "service" ? "true" : undefined}>
            이용약관
          </Link>
          <Link href={legalUrls.privacy} aria-current={area === "privacy" ? "true" : undefined}>
            개인정보 처리방침
          </Link>
        </nav>
        <div className={styles.layout} key={view}>
          <aside className={styles.sidebar}>{menu}</aside>
          <article className="min-w-0">
            <header className={styles.heading}>
              <div>
                {view === area ? (
                  <time dateTime={legalEffectiveDate.iso}>{legalEffectiveDate.text} 시행</time>
                ) : view === "collection" || view === "gender" ? (
                  <span>회원가입 동의문</span>
                ) : (
                  <time dateTime="2026-07-21">2026. 7. 21. 시행</time>
                )}
                <RelatedDocumentLink view={view} />
              </div>
              <h1>{selected.title}</h1>
            </header>
            <details className={styles.mobileMenu}>
              <summary>
                문서 목록{"sections" in selected && selected.sections.length > 0 && " 및 목차"}
                <Icon name="expand_more" size={20} />
              </summary>
              {menu}
            </details>
            {"sections" in selected ? (
              <DocumentContent document={selected} />
            ) : (
              <ScannedDocument {...selected} />
            )}
            <a className={styles.back} href="#document-top">
              맨 위로
              <Icon name="arrow_upward" size={17} />
            </a>
          </article>
        </div>
      </div>
    </SiteLayout>
  );
}
