import Link from "next/link";

import { ROUTES } from "@/shared/config";
import { BtnCta } from "@/shared/ui/btn-cta";
import { Checkbox } from "@/shared/ui/checkbox";
import { Modal } from "@/shared/ui/modal";

import type { useRoomRegistration } from "../model/use-room-registration";

import styles from "./room-registration.module.css";

interface RoomRegistrationConsentProps {
  model: ReturnType<typeof useRoomRegistration>;
}

export function RoomRegistrationConsent({ model }: RoomRegistrationConsentProps) {
  return (
    <Modal
      open={model.consentOpen}
      onClose={model.closeConsent}
      title="개인정보 수집·이용 동의"
      closeIcon={<span className={styles.consentClose}>닫기</span>}
      classNames={{
        panel: styles.consentPanel,
        title: styles.consentTitle,
        closeButton: model.isSubmitting ? styles.consentClosePending : undefined,
      }}
      footer={
        <div className={styles.submissionActions}>
          {model.submissionFailed && (
            <p id="room-intake-submission-error" className={styles.error} role="alert">
              전송하지 못했어요. 입력한 내용은 그대로예요. 다시 시도해 주세요.
            </p>
          )}
          <BtnCta
            className={styles.next}
            disabled={!model.consentAgreed}
            loading={model.isSubmitting}
            aria-describedby={model.submissionFailed ? "room-intake-submission-error" : undefined}
            onClick={() => {
              void model.confirmRegistration();
            }}
          >
            {model.isSubmitting
              ? "전송 중이에요"
              : model.submissionFailed
                ? "다시 전송하기"
                : "동의하고 전송하기"}
          </BtnCta>
        </div>
      }
    >
      <dl className={styles.privacyDetails}>
        <dt>수집 항목</dt>
        <dd>등록자 관계, 지역·아파트 이름, 방·거주 인원, 제공 옵션·시설, 계약 금액, 이름·연락처</dd>
        <dt>이용 목적</dt>
        <dd>방 등록 상담과 매물 등록 안내</dd>
      </dl>
      <Link
        href={ROUTES.privacyPolicy}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.privacyLink}
      >
        개인정보 처리방침 보기
      </Link>
      <p className={styles.privacyRefusal}>
        동의를 거부할 수 있으나, 동의하지 않으면 온라인 등록이 어렵습니다.
      </p>
      <div className={styles.consentChoice}>
        <Checkbox
          id="room-intake-consent"
          size="24"
          checked={model.consentAgreed}
          disabled={model.isSubmitting}
          onChange={(event) => model.setConsentAgreed(event.target.checked)}
        />
        <label htmlFor="room-intake-consent">개인정보 수집·이용에 동의합니다.</label>
      </div>
    </Modal>
  );
}
