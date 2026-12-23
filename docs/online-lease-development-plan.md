# 집주인 온라인 임대차 계약서 개발 계획

2026년 12월 13일 작성, 12월 14일 구현·검증 결과 반영. 대상은 집주인 한 명과 주식회사 핀타가 체결하는 「주택 일부 임대차 및 조건부 전대 동의 계약」이다. 출시 완료 기준은 관리자가 보낸 알림톡에서 시작한 집주인이 회원가입 없이 계약서를 작성하고, 등록 휴대폰에서 보낸 문자로 서명하고, 같은 문서의 PDF를 다시 열어 받을 수 있는 것이다. [Notion 기획안][notion] · [개발 채널 최초 공유][slack-plan] · [Figma 전체 흐름][figma]

**집주인 전용 웹과 계약 전용 BFF를 고객 웹의 `feat/online-lease-web` 브랜치에 구현했다.** BFF는 브라우저 요청을 받아 기존 계약 API를 호출하는 웹 서버다. 12월 14일 로컬 커밋 `e3e1ae9`에서 초대 링크부터 시험 계약 PDF 다운로드까지 브라우저로 확인했다. 다음 단계는 개발 환경의 알림톡·실기기 문자·PDF 워커를 연결한 통합 검증이다. [Figma 구현·검증 명세와 화면 비교](online-lease-figma-spec.md)

회사는 임대료·보증금·특약을 설정하고 서버가 직인을 반영한다. 집주인은 전문에 동의한 뒤 등록 휴대폰에서 문자를 보내며, 옥토모 수신 확인이 체결 시점이다. 12월 7일 합의한 계약·핵심 증빙 보존 기준안은 **실제 계약 종료 후 10년**이다. 최초 예정 종료일만으로 파기를 예약하지 않는다. 공동명의, PASS·서명패드, 학생 계약·정산·갱신 관리는 이 릴리스의 범위에서 제외됐다. [기획안][notion] · [본인 확인 방식 논의](https://hometohq.slack.com/archives/C0BTSGN4PHS/p1796288973299469) · [날짜·보존 결정][slack-date]

## 1. 구현 근거와 현재 상태

로컬 체크아웃보다 GitHub 원격 브랜치가 앞서 있었다. 기준은 API `main@bcc292f`, ADMIN `main@46218d2`, 고객 웹 `dev@1621cf0`이다. 아래 PR은 모두 병합됐다. [API 기준 코드][api-tree] · [ADMIN 기준 코드][admin-tree] · [고객 웹 기준 코드][web-tree]

| 범위 | 확인한 구현 | 이번 개발에 주는 의미 |
| --- | --- | --- |
| API [#101][a101], [#102][a102] | 집주인 계약·등록번호, 링크와 끝 4자리 열람 세션, 부분 저장, 조건·템플릿 버전, 회사 직인이 반영된 불변 HTML | 화면에서 재접속 시 입력을 복원하고, 검토·서명에 서버가 만든 문서를 쓴다. |
| API [#103][a103], [#104][a104], [#105][a105] | 옥토모 문자 서명, 코드·QR·수신 확인과 단일 체결 처리. 계약 키와 기능 플래그를 배포 환경에 연결 | 웹이 등록 휴대폰의 문자 앱을 열고 확인 버튼을 제공한다. 업체 호출과 체결 판정은 API가 수행한다. |
| API [#106][a106], [#107][a107] | 별도 워커가 체결 PDF 생성·비공개 보관, 권한 확인 다운로드와 실패 재처리. 12월 10일 개발 환경에서 비구속성 테스트 문자의 실제 수신부터 PDF 다운로드·해시 대조까지 기록 | 서버 쪽 검증 근거가 있다. 신규 브라우저 화면으로 같은 흐름을 검증하는 일이 남았다. [개발 검증 기록][pdf-dev] |
| API [#109][a109], [#110][a110] | SUPER 목록·상세·활성 템플릿 조회. NHN 알림톡 시작·재발송·PDF 사본 안내, 작업·영수증·전달 결과 추적 | #110 수동 CI의 `Deploy dev EC2`가 성공했다. 웹 URL, 템플릿 승인, 별도 PDF 워커의 현재 이미지·환경과 실제 수신은 출시 점검 대상이다. [개발 배포 실행][api-deploy] |
| ADMIN [#36][d36], [#37][d37], [#38][d38] | 초안 생성, 조건·템플릿 지정, 진행 종료, PDF 다운로드·재처리, 계약 기간과 실제 체결 시각 표시, 알림톡 준비·발송·재발송 상태 | #38 커밋의 Vercel Production 배포 성공 기록이 있다. PR에 기록된 발송 화면 검증은 가상 API 기준이므로, 최종 검증에서 실제 SUPER와 시험 계약을 연결한다. [배포 상태][admin-deploy] · [발송 패널][admin-panel] |
| 고객 웹 [#65][w65], [#71][w71], [#73][w73] | 매물 등록 시 정적 계약서 이미지와 선택 동의, 로그인한 게스트·호스트의 계약 신청·양측 동의, 납부·정산 장부 | 이 흐름들은 각각 매물 등록 또는 입주자 계약이 진입점이다. 최신 dev 트리에 핀타↔집주인 초대 열람·옥토모 서명용 공개 경로와 BFF는 없다. [매물 등록 동의][old-agreement] · [기존 회원 BFF][member-bff] |

추가 PR을 확인하면서 API #108은 학생 신청 인증 키 배포, #111은 CRM 이관, ADMIN #32~35는 오프라인 계약과 정산으로 확인했다. 이 계획에서 재사용하는 집주인 계약 기능의 직접 구현 범위는 **API #101~107·#109~110, ADMIN #36~38**이다. [API PR 이력](https://github.com/hometogether-kr/api/pulls?q=is%3Apr+is%3Amerged) · [ADMIN PR 이력](https://github.com/hometogether-kr/admin/pulls?q=is%3Apr+is%3Amerged)

## 2. 기획·디자인·API 차이와 착수 기준

| 항목 | 확인한 차이 | 구현안과 확인 담당 |
| --- | --- | --- |
| 알림톡 진입 URL | 12월 7일 설계는 `/host-contract/access#token=…`이다. #110의 실제 검증기는 fragment를 거부한다. 테스트에 통과하는 예시는 `/host-contracts/access?token={token}`, `/host-contracts/copy?token={token}`이다. | FE·BE·운영은 이 두 쿼리 경로를 후보로 고정하고 허용 도메인, 최초 요청의 로그 처리, 카카오 버튼 패턴을 함께 검증한다. 템플릿에 등록할 최종 주소는 이 확인 뒤 확정한다. [초기 설계][server-design] · [현행 검증기][url-validator] · [실제 설정 테스트][url-test] |
| 주택 주소와 집주인 주소 | 시안 M/D02는 주택 주소·상세주소를 받는다. M/D04에는 이름·생년월일·휴대폰만 있다. 서버는 완성 문서에 `address`와 별도 `hostAddress`를 모두 요구한다. | 디자인·FE가 M/D04에 ‘집주인 주소’를 추가한다. ‘계약할 집과 동일’은 직접 선택했을 때만 복사한다. 서로 다른 두 주소로 끝까지 체결되는지 확인한다. [본인 정보 시안][f-host] · [입력 검증][input-src] |
| 공간·시설의 ‘기타’ | M/D03-B에는 ‘기타’ 카드와 자유입력 한 칸이 있다. API와 계약서 양식에는 공동사용과 사용 시설이 각각 있다. | **결정.** 입력 라벨은 ‘기타’로 하고 공간과 시설을 한 칸에 자유롭게 적는다. FE는 새 입력을 `sharedSpaces`의 `other`와 `otherSharedSpace`에 저장한다. ‘베란다, 건조기’라고 입력하면 계약서의 ‘공동사용’ 줄에 이 문구가 한 번 표시된다. 세탁기 카드를 따로 선택하면 `facilities`의 `washer`로 저장한다. [기타 시안][f-other] · [입력 검증][input-src] · [계약서 양식][lease-template] |
| 전문·필수 동의 | M/D06에는 체크 두 개가 있고, 12월 7일 확정 동의문에는 PDF 교부까지 포함된다. API는 `consentText`, `consentVersion`과 한 번의 `accepted: true`를 사용한다. | 두 확인 항목을 기본 미선택으로 두고 서버의 동의 원문을 그대로 읽을 수 있게 한다. 두 항목이 모두 선택된 현재 문서에서만 코드 발급을 요청한다. 문구나 문서가 바뀌면 선택을 초기화한다. 별도 항목별 증빙이 필요하다는 결정이 생기면 BE 명세 변경으로 다룬다. [확정 동의문][slack-date] · [서명 규약][sign-doc] |
| 요약·연락처 안내 | 집주인이 작성한 `contactPhone`은 계약서에 기재된다. 알림톡 수신, 열람 시 끝 4자리 확인, 서명 문자 발신번호 확인에는 관리자가 사전 등록한 `registeredPhone`을 쓴다. 집주인용 요약은 금액·기간·버전을 제공한다. | **연락처 디자인 결정.** M/D04의 연락처 입력은 기존 Figma 문구·배치를 따른다. M/D07과 E3에서 발신에 사용할 등록번호 끝자리는 이번 열람에서 확인한 네 자리로 표시한다. 특약 원문은 보호된 전문에서 표시한다. 독립 요약란에 특약이 필요하면 BE에 읽기 응답을 요청한다. [본인 정보 시안][f-host] · [집주인 요약][summary-src] · [계약서 양식][lease-template] · [서명 규약][sign-doc] |
| 링크 만료·문의 | E1과 E6는 서로 다른 그림이지만 세션 교환은 번호 불일치·만료·폐기 등에 공통 `401 ACCESS_DENIED`를 돌려준다. E6의 ‘새 링크 요청’에 대응하는 집주인용 발송 API도 없다. | 입력 재확인과 담당자 문의를 함께 안내한다. 만료를 확정할 근거가 있는 경우만 만료 문구를 사용한다. PM·운영이 문의 도착 채널과 담당자를 확정하고 재발송은 기존 관리자 기능으로 처리한다. [열람 서비스][access-src] · [관리자 발송][d38] |
| 지급일·입주일 | 지급 조건은 ‘입주일 기준 선불 계좌이체’로 확정됐고 개발 템플릿에 반영됐다. 12월 10일 논의에서는 입주일은 관리자 내부 보관, 월세 지급일 문자 제공은 아이디어로 남았다. ADMIN 구현 문서도 입주일·정기 SMS를 보류했다. | 기존 지급 조건으로 웹을 연결한다. 입주일 내부 필드의 출시 필요 시점은 PM·운영이 결정한다. 필요 시 API·ADMIN 후속 작업으로 저장·수정·감사와 문서 기간 비영향을 검증한다. 정기 안내는 대상·시점·문구가 정해진 뒤 별도로 산정한다. [지급일 논의][slack-move] · [템플릿 등록 기록][document-doc] · [ADMIN 범위][admin-doc] |

## 3. 화면과 API 연결

아래에서 `C`는 API의 `/host-contracts/:id`, `S`는 `C/signing-challenges/:challengeId`다. 브라우저는 같은 출처의 계약 전용 BFF를 통해 호출한다. 모바일 390×844와 데스크톱 1440×1024가 한 계약 상태를 공유한다. [화면별 프레임·문구·상태](online-lease-figma-spec.md)

| 화면 | 읽기·쓰기 | 화면에서 보장할 동작 |
| --- | --- | --- |
| M/D01 열람 | `POST /host-contract-access/sessions`에 `{token,last4}` → 201. 이후 `GET C`, `GET C/result` | 앞자리 0이 있는 네 자리도 문자열로 전송한다. 인증 전에는 일반 안내만 보인다. 성공 후 진행 중이면 저장 위치를 복원하고, 체결됐으면 완료·사본 화면을 연다. |
| M/D02 주택 | `GET C/inputs`, `PATCH C/inputs`에 `{expectedInputVersion,input}` | 기존 주소 검색을 연결하고 선택 주소와 동·호수를 서버의 `address` 한 값으로 저장한다. 재접속 시 저장된 전체 주소를 보이고 재검색으로 수정한다. 기존 문자열에서 동·호수를 임의 분리하지 않는다. |
| M/D03, 03-B 임대 공간 | 같은 입력 PATCH | `rentedRoomCount`는 1~100 정수, `rentedRoomDescription`은 위치·특징이다. 초기 선택은 비워 둔다. ‘기타’ 선택 시 다른 선택을 유지한 `sharedSpaces` 배열에 `other`를 추가하고 `otherSharedSpace`에 자유입력값을 함께 보낸다. 선택했으면 공백을 제외한 내용이 필요하며 서버 허용 길이는 앞뒤 공백 제거 후 100자다. 해제하면 배열에서 `other`를 빼서 저장한다. |
| M/D04 본인 정보 | 같은 입력 PATCH | `hostName, hostAddress, hostBirthDate, contactPhone`을 저장한다. 생년월일 8자리 입력을 유효한 `YYYY-MM-DD`로 변환하고 미래 날짜를 안내한다. 연락처는 시안대로 입력받고 하이픈을 제거한 010 11자리를 `contactPhone`으로 저장한다. |
| M/D05 지급 계좌 | 같은 입력 PATCH 성공 후 `POST C/documents`에 `{inputVersion,conditionsVersion}` | `bankName, accountNumber, accountHolder`를 저장한다. 계좌는 하이픈 제거 후 6~30자리 문자열로 다뤄 앞자리 0을 보존한다. 유효 템플릿과 저장 버전이 확인된 뒤 검토 화면을 연다. |
| M/D06 검토, M/D09 전문 | `GET C/documents/current`, `GET C/documents/current/html` | 원 단위 금액·기간·공간을 읽기 전용으로 표시한다. HTML은 같은 출처의 보호 경로에서 CSP를 유지한 격리 뷰어로 연다. 전문·직인·특약은 서버 원본을 사용한다. 입력 수정이나 회사 조건 변경으로 버전이 달라지면 다시 생성·검토·동의한다. 첫 문서의 한국 날짜로 정해진 계약 기간은 재생성 후에도 유지한다. |
| M/D07 코드와 문자 | `POST C/signing-challenges`에 UUID `Idempotency-Key`와 `{documentVersion,documentHash,consentVersion,accepted:true,presentation}`. QR 복구는 `POST S/qr` | API의 6자리 코드·수신번호·`expiresAt`·`nextIssueAt`을 사용한다. 모바일은 `smsUriIos` 또는 `smsUri`, 데스크톱은 현재 시도의 `qrCode`를 쓴다. 모바일과 데스크톱 모두 기본 화면(M/D07)과 수신 대기 화면(E3)에서 ‘문자 앱을 열 수 없나요?’를 펼쳐야 받는 번호·인증코드와 각각의 복사 버튼이 보인다. 화면을 전환하면 안내가 다시 접힌다. QR만 실패하면 같은 시도로 QR을 다시 받는다. |
| M/D07 수신 확인 | 사용자가 누를 때 `POST S/confirm`. 202 `waiting` 또는 200 `completed`. 응답 유실 시 `GET C/result` | `nextCheckAt`까지 재확인을 막고 자동 문자 조회는 하지 않는다. 3분 유효, 새 발급은 60초 이후다. 재발급하면 예전 코드·QR을 치운다. 서버가 완료를 반환한 뒤 M/D08로 전환한다. |
| M/D08 완료, E5 사본 | `GET C/result`, 준비 시 `GET C/pdf` | `completedAt`은 한국 시간, 날짜 전용 계약 기간은 원 날짜로 표시한다. `queued/running/retry`면 ‘준비 상태 확인’, `needs_attention`이면 완료 상태와 문의를 표시한다. `ready`일 때 인증된 PDF를 다운로드한다. 사본 알림톡으로 다시 들어오면 끝 4자리 확인 후 이 화면으로 직접 온다. |

기존 작성본에 `otherFacility`가 있으면 ‘기타’ 한 칸에 함께 복원한다. 사용자가 이 값을 그대로 두면 원래 저장 위치를 보존한다. 직접 수정하면 새 문구를 `otherSharedSpace`에 한 번만 저장하고, 해제하면 양쪽 배열에서 `other`만 제거한다. [입력 검증][input-src] · [부분 저장][doc-service]

입력·문서·서명·교부의 HTTP 경로와 상태 코드는 각 컨트롤러와 운영 문서에서 대조했다. [접근 API][access-doc] · [입력·문서 API][document-doc] · [서명 API][sign-doc] · [PDF API][pdf-doc]

| 대표 응답 | 사용자에게 보일 상태와 복구 |
| --- | --- |
| 세션 교환 401 `ACCESS_DENIED`, 인증 후 401 `ACCESS_EXPIRED` | 교환 실패는 끝자리 확인·문의, 만료 세션은 계약 전용 재열람으로 연결한다. 다른 계약의 404는 정보 없이 접근 안내만 제공한다. |
| 422 `INPUT_INVALID`, 409 `VERSION_CONFLICT` | 현재 단계의 허용 값·형식을 확인해 입력을 유지한다. 버전 충돌은 최신 서버 입력·조건을 읽고 사용자 확인 후 저장한다. |
| 409 `DOCUMENT_NOT_READY` 또는 `DOCUMENT_VERSION_MISMATCH` | 검토 중인 문서·동의·인증 상태를 정리하고 현재 버전의 전문을 새로 연다. 유효한 템플릿이 없으면 관리자 확인을 안내한다. |
| 202 `waiting`, 410 `CHALLENGE_EXPIRED` 또는 `CHALLENGE_REVOKED` | 수신 대기는 같은 코드로 재확인한다. 만료는 새 코드, 폐기는 현재 문서·접근 상태를 재조회한 후 진행한다. |
| 429 `ACCESS_RATE_LIMITED`·`SIGNING_RATE_LIMITED`·`OCTOMO_RATE_LIMITED`, 옥토모 503 | 열람·서명·공급자 제한을 구분해 기다리거나 담당자에게 연결한다. 503은 일시 장애 안내와 재시도를 제공한다. |
| 409 `PDF_NOT_READY`, 503 `PDF_READ_FAILED` | 준비 중에는 결과를 다시 읽고, 보관본 조회 실패에는 다운로드 재시도와 문의를 제공한다. 체결 일시와 완료 상태는 유지한다. |

## 4. BFF와 복구 처리

1. **링크 접수.** `/host-contracts/access`와 `/host-contracts/copy`를 서버가 먼저 받는다. 제안 방식은 짧게 만료되는 HttpOnly 임시 쿠키에 봉인된 초대 정보를 담고, 토큰 없는 끝 4자리 화면으로 즉시 303 이동하는 것이다. 링크 미리보기 GET만으로 인증·소비·발송이 일어나지 않아야 한다. 첫 GET부터 CDN·웹 로그에서 토큰을 마스킹하고, 리디렉션·페이지·오류에 `no-store`와 `no-referrer`를 적용한다. 확인 전에는 분석 스크립트나 외부 리소스가 진입 URL을 읽지 않게 한다. 쿼리 마스킹을 보장할 수 없는 환경은 FE·BE·운영이 URL 계약을 다시 정한 뒤 활성화한다. [알림톡 URL 규칙][url-validator] · [쿼리의 로그 노출 경로][owasp] · [Referrer-Policy][referrer]
2. **계약 전용 세션.** 교환 응답의 `sessionToken`은 BFF만 받고 만료 시각에 맞춰 Secure·HttpOnly·SameSite=Lax 쿠키로 설정한다. API가 정한 세션 유효기간은 최대 30분, 초대는 발급 후 72시간이다. 계약 ID·진입 용도에 맞게 쿠키를 구분해 다른 계약 탭이나 사본 열람이 진행 중인 세션을 덮어쓰지 않게 한다. 가입·로그인 상태와 독립시키고 계약 401은 끝 4자리 재확인으로 보낸다. 임시 정보도 만료됐다면 유효한 알림톡 링크를 다시 열도록 안내한다. [열람 서비스][access-src] · [회원 웹의 전역 401 처리][query-provider]
3. **서버 연결.** 허용된 메서드·경로만 전달한다. 세션 교환을 포함한 쓰기 요청은 설정된 공개 Origin과 CSRF 토큰을 확인한다. 서버에서 BFF 서명 컨텍스트를 만들고, 세션 발급 후에는 `Authorization: HostContract …`를 붙인다. 운영 진입 경로에서 검증한 IP·UA를 쓰며 API 가드의 원래 경로·본문 해시·시각·매 요청 새 nonce 규약을 맞춘다. 기존 ingress 도우미의 `v4:`/`v6:` 표기는 API가 기대하는 IP 리터럴로 변환·검증해야 한다. HTML의 CSP, PDF의 Content-Type·Content-Disposition, 모든 오류의 캐시 차단을 실제 BFF 응답에서 확인한다. [서버 가드][guard] · [기존 ingress 도우미][ingress] · [기존 간편 접수 Route Handler][intake]
4. **이어서 작성.** 화면의 ‘저장하고 다음’은 해당 단계의 변경분만 전송한다. 응답의 `inputVersion`을 다음 쓰기에 쓰고, 새로고침은 계약 요약·입력·현재 문서·결과로 복원한다. 409 충돌은 사용자 입력을 메모리에 보존하면서 최신 저장본을 다시 읽고 차이를 보여 준다. 서버 값을 자동 덮어쓰지 않는다. `TEMPLATE_NOT_READY`는 담당자 확인, `DOCUMENT_DAY_CHANGED`는 최신 상태 확인 후 문서 생성 재시도로 처리한다. 계좌·생년월일·세션 토큰·코드·QR을 브라우저 영속 저장소나 분석 이벤트에 남기지 않는다. [문서 서비스][doc-service]
5. **문자 앱 복귀와 재시도.** 같은 발급 요청의 통신 재시도에는 같은 UUID·본문을 쓰고, 사용자가 새 코드를 요청할 때 새 UUID를 사용한다. BFF 세션에 연결된 단기 상태로 시도 ID·발급 키·문서 버전을 복구할 수 있게 한다. 카카오 인앱 브라우저가 페이지를 다시 로드하면 먼저 `result`를 읽는다. 완료면 사본 화면으로, 진행 중이고 유효한 시도가 있으면 기존 확인 버튼으로 복귀한다. 이미 발급된 데스크톱 시도를 복원할 때 QR 요청의 5초 제한에 걸리면 BFF가 5초 후 같은 키·본문으로 한 번만 재시도한다. 다시 제한되면 복원 화면에서 재시도하거나 이미 보낸 문자의 수신을 확인할 수 있다. 신규 코드 발급 제한은 E7에서 안내한다. 정보·조건이 바뀌면 기존 시도를 정리하고 최신 전문을 다시 보여 준다. [서명 서비스][sign-src]
6. **운영 복구.** SUPER 관리자는 현재 계약 상세에서 계약 링크 재발송, 생성 실패로 운영 확인이 필요한 PDF 재처리, 준비된 PDF 사본 안내 재발송을 할 수 있다. 진행 링크 재발송은 이전 링크·세션·미완료 인증을 폐기하고 저장 입력과 문서를 보존한다. 사본 재발송은 직전 사본 접근만 교체한다. [관리자 발송 패널][admin-panel] · [관리자 액션][admin-actions] · [알림톡 운영 규약][nhn]

   **12월 14일 결정.** 아래 두 작업의 SUPER 전용 API는 구현돼 있다. 관리자 계약 상세의 실행 버튼은 ADMIN 후속 개발로 남긴다. 이번 고객 웹은 기존 관리자 발송·PDF 기능과 연결해 출시 검증을 진행한다.

   | 작업 | 기존 API와 처리 결과 |
   | --- | --- |
   | 체결 전 등록 휴대폰 번호 변경 | `POST /admin/host-contracts/:id/contact-change`. 진행 중인 계약의 등록번호를 교체한다. 이전 링크·세션·미완료 인증·서명 전 문서가 무효화된다. 담당자는 변경 후 새 번호로 링크를 발송하고 집주인은 저장한 입력을 확인한 뒤 새 문서에 동의한다. [접근 API][access-doc] · [문서 서비스][doc-service] |
   | 문자 서명 코드 발급 제한 해제 | `POST /admin/host-contracts/:id/signing-unlock`. 진행 중 계약에서 해당 계약·등록번호의 발급 제한을 풀고 미완료 코드를 폐기한다. 집주인은 새 코드를 발급받는다. 열람 단계의 끝 4자리 오입력 제한은 별도다. [서명 API][sign-doc] |

## 5. PR 순서, 담당과 완료 기준

예상 공수는 고객 웹 개발자 1명이 기존 API를 사용하고, 디자인·BE·운영이 필요한 결정을 지원하는 경우 **10~15인일**이다. NHN 심사 대기와 별도 API·ADMIN 기능 추가는 이 범위 밖의 일정이다. PR 번호는 작업 순서를 뜻한다.

| 작업 | 선행·주담당 | 예상 | 머지 또는 완료 기준 |
| --- | --- | --- | --- |
| 0. 화면·연동 명세 확정 | 기획·디자인·FE·BE·운영 | 0.5~1일 | 두 링크 형식, 집주인 주소, 동의 표시, 문의 경로를 확정한다. 샘플 데이터와 기준 프레임을 고정하고 알림톡 승인 준비를 시작한다. |
| PR 1. 공개 진입·계약 전용 BFF·끝 4자리 | 0 → FE, BE 서명 규약 대조 | 2~3일 | 링크로 접근해 깨끗한 주소에서 인증하고 올바른 계약의 요약을 읽는다. 회원·비회원, 잘못된 끝자리, 만료, 다른 계약, 새 링크, 교차 출처 거부를 확인한다. |
| PR 2. 반응형 공통 화면과 작성 단계 | PR 1 → FE·디자인 | 2~3일 | M/D02~05와 03-B를 저장·복원한다. 미완성·형식 오류·중복 클릭·두 탭 수정에서 기존 입력을 보전한다. 실제 주소 검색과 긴 주소, 모바일 키보드에서 다음 버튼에 도달한다. |
| PR 3. 문서 생성·전문·동의 | PR 2 → FE·BE | 1.5~2일 | M/D06·09에서 회사 직인·특약·금액·당사자 주소를 확인한다. 표시 중 조건 변경을 감지하면 이전 동의로 발급할 수 없고, 재생성 전후 최초 기간이 같다. |
| PR 4. 문자 앱·QR·수신 확인 | PR 3 → FE·BE | 1.5~2일 | M/D07, E3·E4·E7을 구현한다. 한 시도에서 QR 복구·수신 재확인이 되고, 발급 응답 유실 및 확인 중 재진입에도 체결 결과가 한 건이다. |
| PR 5. 완료·보호된 PDF·사본 링크 | PR 1의 사본 진입 + PR 4 → FE | 1~1.5일 | M/D08·E5에서 준비 중·운영 확인·다운로드를 구분한다. 사본 재발송 뒤 이전 사본 접근만 종료되고 서명자 화면에서는 같은 PDF를 받을 수 있다. |
| 통합·실기기·출시 검증 | PR 1~5 → FE·QA·운영, BE 워커 확인 | 1.5~2.5일 | 개발 환경의 비구속성 시험 계약으로 관리자 시작부터 사본 재열람까지 통과한다. Figma 비교 결과, 기기별 문자 앱 복귀, 발송·PDF 상태를 기록한다. |

12월 14일 고객 웹 `feat/online-lease-web` 작업 브랜치를 `origin/dev@1621cf0`에서 분기했다. 공개 링크는 `src/app/host-contracts/{access,copy}/`가 받는다. 열람 화면과 계약 BFF를 `/host-contracts/open/[flow]` 아래에 함께 두어 한 계약의 쿠키를 그 경로에서만 사용한다. 화면 조합은 `src/pages-layer/online-lease/`, API 응답 모델은 `src/domains/online-lease/`, 작성·서명·복구 동작은 `src/features/online-lease/`에 있다. 문의는 기존 고객 웹의 홈투게더 카카오 채널을 연결했다. 출시 전 운영이 계약 문의 수신처를 확인한다. [고객 웹 개발 가이드][web-guide] · [Figma와 컴포넌트 대조](online-lease-figma-spec.md)

## 6. 출시 검증과 운영 인계

| 시험 | 통과 기준 |
| --- | --- |
| 열람·복원 | 숫자 0으로 시작하는 끝 4자리, 오입력·횟수 제한, 30분 세션 만료, 72시간 초대 만료, 진행 종료, 다른 계약의 세션을 확인한다. 인증 전 개인정보가 보이지 않고 재인증 후 마지막 저장본으로 돌아온다. |
| 계약 원본 | ‘기타’에 ‘베란다, 건조기’를 입력하고 세탁기도 선택한다. 저장·재접속 후 입력을 복원하며, 계약서 ‘공동사용’에 자유입력이 한 번, ‘사용 시설’에 세탁기가 나온다. 기타 선택만 해제하면 자유입력만 빠진다. 두 주소가 다른 경우, 보증금 0원, 특약 유무, 긴 주소·특약, 윤년 날짜도 확인한다. 동일 버전 재생성은 같은 문서, 실제 변경은 새 문서가 된다. 열람한 전문과 발급 요청의 버전·해시가 일치한다. |
| 서명 | iOS Safari·Android Chrome·카카오 인앱·데스크톱 QR을 검증한다. 다른 발신번호·미수신은 체결되지 않고, 옥토모 장애는 대기와 구별된다. 만료·재발급·중복 확인·체결 응답 유실 뒤에도 서명 한 건·완료 결과 한 건이다. |
| 사본 | 서명 직후 PDF 준비 중, 준비 완료, 생성 실패와 관리자 재처리, 사본 전용 링크의 끝 4자리 재확인을 검증한다. 집주인과 SUPER가 같은 시험 계약의 같은 PDF를 받고 비인가 요청에는 파일이 나오지 않는다. |
| 알림톡 | ‘홈투게더’ 채널의 NHN 승인 코드 3종·버튼명·URL과 환경별 준비 상태를 맞춘다. 시작·재발송은 관리자 클릭, 사본 안내는 새 PDF 보관 후 자동이다. 202 대기·접수·전달을 구분한다. 명확한 실패는 최초 포함 최대 5회 카카오 재시도, 결과 불명은 운영 확인 후 재발송이며 SMS 자동 대체는 꺼져 있다. 기존 PDF 소급 발송도 대상에서 제외돼 있다. [12월 11일 최종 결정][slack-nhn] · [발송 구현][nhn] |
| 화면·회귀 | 기준 viewport와 같은 데이터·상태에서 실제 브라우저와 Figma를 겹쳐 비교한다. 중간 폭, 텍스트 확대, 키보드 포커스, 스크롤 끝, 긴 문구를 확인한다. 기존 매물 등록 선택 동의와 회원 계약관리도 각 진입점에서 확인한다. 자세한 기록 양식은 [시각 검증 명세](online-lease-figma-spec.md)에 있다. |

**출시 순서.** 웹과 계약 전용 BFF를 개발 환경에서 먼저 연결한다. 운영·BE는 해당 환경의 API·migration, 활성 템플릿, 별도 PDF 워커 이미지와 알림 플래그의 일치를 확인한다. 특히 #110의 API 개발 배포 성공 기록과 PDF 워커 교체 여부는 별개다. NHN이 승인한 코드·버튼·URL이 갖춰지면 합의한 시험 번호와 일정에 세 종류를 실제 수신해 본다. 운영 환경에서도 대상 호스트·템플릿·권한을 확인한 뒤 고객 발송을 연다. [배포·활성화 절차][nhn]

**12월 14일 검증 결과.** 변경 파일의 ESLint·Prettier, TypeScript 검사, 입력 저장·복원 회귀 검사와 Next.js 프로덕션 빌드(`next build --webpack`)를 통과했다. Chromium에서 실제 웹과 계약 BFF를 로컬 모의 API에 연결해 정상·예외 Figma 27개 프레임을 비교했다. API 기준 커밋의 렌더러와 계약서 양식으로 ‘기타’·집주인 주소·연락처가 원본에 반영되는지 확인했고, 다운로드한 시험 PDF를 제공한 파일과 바이트 단위로 대조했다. 출시 전에는 운영 문의 수신처, 최초 링크의 CDN·호스팅·APM 로그 마스킹, 승인된 알림톡·실기기 서명·PDF 워커를 확인한다. [브라우저 검증 자료](online-lease-figma-spec.md#2026년-12월-14일-브라우저-검증) · [고객 웹 개발 가이드][web-guide]

[notion]: https://app.notion.com/p/42c63a07b34a80f3b99ff004c6ad2342
[slack-plan]: https://hometohq.slack.com/archives/C0BTSGN4PHS/p1796454622634529
[slack-date]: https://hometohq.slack.com/archives/C0BTSGN4PHS/p1796637990961999
[slack-move]: https://hometohq.slack.com/archives/C0BTSGN4PHS/p1796884147191329
[slack-nhn]: https://hometohq.slack.com/archives/C0BTSGN4PHS/p1796976490865279
[figma]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=97-909
[f-host]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1171
[f-other]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=113-1693
[api-tree]: https://github.com/hometogether-kr/api/tree/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract
[admin-tree]: https://github.com/hometogether-kr/admin/tree/46218d2290b475f7115a7344bfbfe20d1c96c541/features/host-contracts
[web-tree]: https://github.com/hometogether-kr/hometgr-client/tree/1621cf010cd21e1c297340fe8241b48728169558/src/app
[a101]: https://github.com/hometogether-kr/api/pull/101
[a102]: https://github.com/hometogether-kr/api/pull/102
[a103]: https://github.com/hometogether-kr/api/pull/103
[a104]: https://github.com/hometogether-kr/api/pull/104
[a105]: https://github.com/hometogether-kr/api/pull/105
[a106]: https://github.com/hometogether-kr/api/pull/106
[a107]: https://github.com/hometogether-kr/api/pull/107
[a109]: https://github.com/hometogether-kr/api/pull/109
[a110]: https://github.com/hometogether-kr/api/pull/110
[d36]: https://github.com/hometogether-kr/admin/pull/36
[d37]: https://github.com/hometogether-kr/admin/pull/37
[d38]: https://github.com/hometogether-kr/admin/pull/38
[w65]: https://github.com/hometogether-kr/hometgr-client/pull/65
[w71]: https://github.com/hometogether-kr/hometgr-client/pull/71
[w73]: https://github.com/hometogether-kr/hometgr-client/pull/73
[api-deploy]: https://github.com/hometogether-kr/api/actions/runs/48795670863/job/150022841981
[admin-deploy]: https://vercel.com/hometogethers-projects-5dc18f8f/admin/3yiD3J24iUewdHs9kBni6spWP5iX
[access-doc]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-access.md
[server-design]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/superpowers/specs/2026-12-07-host-online-lease-design.md
[document-doc]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-documents.md
[sign-doc]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-signing.md
[pdf-doc]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-pdf.md
[pdf-dev]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-pdf-dev-rollout.md
[nhn]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-nhn-delivery.md
[url-validator]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/delivery/host-contract-delivery.settings.ts
[url-test]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/delivery/host-contract-delivery.settings.spec.ts
[access-src]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/host-contract-access.service.ts
[summary-src]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/host-contract.types.ts
[input-src]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/documents/host-contract-input.ts
[lease-template]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/templates/host-lease-v1.txt
[doc-service]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/documents/host-contract-document.service.ts
[sign-src]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/signing/host-contract-signing.service.ts
[guard]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/src/modules/host-contract/host-contract.guards.ts
[admin-doc]: https://github.com/hometogether-kr/admin/blob/46218d2290b475f7115a7344bfbfe20d1c96c541/docs/host-online-contracts.md
[admin-actions]: https://github.com/hometogether-kr/admin/blob/46218d2290b475f7115a7344bfbfe20d1c96c541/features/host-contracts/actions.ts
[admin-panel]: https://github.com/hometogether-kr/admin/blob/46218d2290b475f7115a7344bfbfe20d1c96c541/features/host-contracts/delivery-panel.tsx
[member-bff]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/app/api/bff/%5B...path%5D/route.ts
[query-provider]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/app/query-provider.tsx
[ingress]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/shared/api/cloudflare-ingress/server.ts
[intake]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/features/register-room/api/receive-room-intake.server.ts
[old-agreement]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/features/review-host-contract/ui/host-contract-agreement.tsx
[web-guide]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/docs/development-guide.md
[owasp]: https://owasp.org/www-community/vulnerabilities/Information_exposure_through_query_strings_in_url
[referrer]: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy
