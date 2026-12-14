# hometgr-client

어르신과 청년의 주택 공유 서비스, 홈투게더의 고객용 웹 애플리케이션입니다.

Next.js App Router, React, TypeScript, Tailwind CSS, TanStack Query, Zod를 사용합니다.
설치 버전과 실행 명령은 `package.json`과 `pnpm-lock.yaml`에서 확인합니다.

## 문서

- [Notion 웹사이트 기능명세서](https://app.notion.com/p/41b63a07b34a80f2b8ffd3b5c17e6394)
  — 제품 요구사항, 기능 정책, 구현 및 검증 기록
- [AGENTS.md](./AGENTS.md)
  — AI 작업 범위, 보호 파일, Git·배포·환경 관리 규칙
- [상세 개발 가이드](./docs/development-guide.md)
  — 코드 구조, 개발 원칙, 검증 기준
- [docs/](./docs/)
  — 구현 계획, API 협의, 인계 및 과거 검증 기록

Notion 문서는 접근 권한이 필요합니다.

기능 변경 전 관련 기능명세서·Figma·API 계약을 확인합니다.
과거 문서는 기준일과 후속 기록을 확인하고, 현재 구현 상태와 구분합니다.

## 로컬 실행

기존 환경에서는 설치된 의존성과 캐시를 재사용합니다.
처음 준비하거나 의존성 변경을 반영해야 할 때 설치합니다.

기존 lockfile을 유지하며 설치하려면 다음 명령을 사용합니다.

```bash
pnpm install --frozen-lockfile
```

의존성 변경 작업이라면 `package.json`과 lockfile 변경 범위를 함께 확인합니다.
AI의 의존성·설정 변경은 `AGENTS.md`의 보호 파일 규칙을 따릅니다.

담당자가 `.env.local`에 다음 값을 준비합니다.
현재 저장소에는 `.env.example`이 없습니다.

```dotenv
API_BASE_URL=<공유받은 개발 API origin>
APP_BASE_URL=http://localhost:3000
```

`API_BASE_URL`의 자리표시자를 실제 개발 API origin으로 교체합니다.
기존 `.env.local`이 있으면 필요한 항목만 확인하고 전체를 덮어쓰지 않습니다.

```bash
pnpm dev
```

다른 포트를 사용하면 `APP_BASE_URL`도 실제 접속 origin과 맞춥니다.
실행 중인 서버의 브랜치·설정·포트가 작업과 일치하면 우선 재사용합니다.
기존에 검증된 시작 방법이 있다면 함께 확인합니다.

| 환경변수 | 용도 |
| --- | --- |
| `API_BASE_URL` | 일반 서비스 NestJS API 서버 origin |
| `APP_BASE_URL` | 고객용 앱 origin. 인증 콜백과 화면 이동에 사용 |

두 변수는 서버 전용이며 `NEXT_PUBLIC_` 접두사를 붙이지 않습니다.
AI는 명시적인 요청이나 허용 없이 `.env*`를 수정하지 않습니다.

## 외부 연동 설정

사용하는 기능에 필요한 설정을 확인합니다.
서버 비밀값은 Git에 커밋하지 않습니다.

| 기능 | 설정 또는 확인 위치 |
| --- | --- |
| 카카오 채널 | `NEXT_PUBLIC_KAKAO_CHANNEL_PUBLIC_ID`, `NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY` |
| 카카오 지도 | `NEXT_PUBLIC_KAKAO_MAP_JAVASCRIPT_KEY`. 기존 `NEXT_PUBLIC_KAKAO_JAVASCRIPT_KEY`도 대체 설정으로 사용 |
| 카카오 리드 접수 | 서버 전용 `LEAD_SERVICE_BASE_URL` |
| Google Sheets 유입 기록 | `src/shared/config/marketing-attribution-env.server.ts` |
| 신한 신청 | `src/features/shinhan-bridge/config/environment.server.ts` |
| 신한 베타 추적 | `src/features/beta-tracking/config/environment.server.ts` |

카카오 JavaScript 키는 브라우저용 키입니다.
REST API 키나 Admin 키로 대체하지 않습니다.

Google Sheets 유입 기록은 Vercel OIDC와 Google Workload Identity Federation을
사용합니다. 서비스 계정 private key 파일을 추가하는 방식으로 대체하지 않습니다.

신한 신청과 베타 추적은 환경·origin·연결 조건을 별도로 검증합니다.
소스가 존재하는 것과 해당 환경에서 실제로 활성화된 것은 구분합니다.

### 집주인 온라인 임대차 계약

알림톡 진입 경로는 `/host-contracts/access?token={token}`과 `/host-contracts/copy?token={token}`입니다. 템플릿에 연결하기 전에 최초 요청의 쿼리가 CDN·호스팅·APM 로그에서 마스킹되는지 확인합니다. 웹은 즉시 토큰 없는 주소로 이동하며 계약별 쿠키를 그 경로 아래로 제한합니다.

계약 웹 서버에는 API와 동일한 `HOST_CONTRACT_BFF_KEY`(32바이트 정규 base64)와 기존 `API_BASE_URL`, `APP_BASE_URL`을 설정합니다. HTTPS 환경의 IP는 Vercel의 `x-vercel-forwarded-for`를 사용합니다. Cloudflare 프록시를 거치는 배포에서는 전용 `HOST_CONTRACT_CF_INGRESS_SECRET`(64자리 소문자 hex)과 ingress에서 덮어쓴 `x-host-contract-ingress-key`, `x-host-contract-visitor-ip`를 함께 설정합니다. 웹과 API 주소가 모두 로컬 루프백인 경우에는 로컬 IP로 서명합니다.

계약 입력의 단일 ‘기타’ 저장, 기존 작성본 복원, 계좌번호·연락처 정규화는 `node scripts/verify-online-lease-input.mjs`로 검증합니다.

## 인증 구조

일반 서비스 인증은 Next.js Route Handler를 BFF로 사용합니다.
BFF는 브라우저와 백엔드 사이에서 인증과 API 요청을 중계합니다.

```text
브라우저 → /auth/kakao → 카카오 인증
카카오 → /auth/kakao/callback → 서버에서 인가 코드 교환
BFF → HttpOnly 쿠키 저장 → 화면 이동
브라우저 → /api/bff/<경로> → 인증 토큰을 붙여 백엔드 호출
```

인증 토큰은 HttpOnly 쿠키로 관리합니다.
일반 BFF는 401 응답 시 갱신 토큰이 있으면 토큰 갱신을 한 번 시도하고,
갱신 성공 후 원래 요청을 재시도합니다.

카카오 콜백 주소는 `{APP_BASE_URL}/auth/kakao/callback`입니다.
백엔드 설정 및 카카오 개발자 콘솔의 Redirect URI와 일치해야 합니다.
실제 로그인 성공 여부는 각 환경에서 확인합니다.

## 코드 구조

`src/`는 Feature-Sliced Design을 따릅니다.

```text
app          라우트, 레이아웃, Provider, 전역 설정
pages-layer  라우트별 페이지 조립
widgets      복합 UI 블록
features     사용자 행동과 기능
domains      비즈니스 개념과 모델
shared       공통 UI와 기반 도구
```

의존성은 상위 계층에서 하위 계층으로 흐릅니다.
슬라이스 구조·공개 진입점·코드 작성 기준은 상세 개발 가이드를 따릅니다.

## 주요 경로

| 영역 | 경로 | 관련 문서 |
| --- | --- | --- |
| 입주자 메인·매물 탐색 | `/`, `/rooms`, `/rooms/[id]` | [미리보기·상태 재현](./src/features/preview-rooms/README.md) |
| 집주인 소개·상담 | `/intro/host` | [상담 연동](./docs/host-consultation-integration.md) |
| 매물 등록·관리 | `/listing/new`, `/listing/manage` | [등록 연결 기록](./docs/listing-contract-stage-1.md) |
| 간편 방 등록 | `/room-register` | [화면 구현 기록](./docs/room-register-ui-implementation.md) |
| 방문 예약 | `/reservations`, `/host/reservations` | [예약 계획](./docs/visit-reservation-plan.md) |
| 신한 신청 | `/shinhan` | [운영 연결 이력](./docs/shinhan-production-branch.md) |
| 신한 베타 추적 | `/api/beta/events` | [전송 연결 기록](./docs/shinhan-beta-handoff/server-transport-readiness.md) |

간편 방 등록은 현재 입력·동의·완료 화면까지 구현된 상태입니다.
동의 후 완료 화면으로 전환되지만 저장 API·중계 경로·DB 저장은 연결되지 않았습니다.

연결된 문서는 계획 또는 검증 당시의 기록일 수 있습니다.
경로의 존재만으로 기능 전체의 운영 검증이 완료됐다고 판단하지 않습니다.

## 검증 명령

변경 범위에 맞는 검사를 선택합니다.

```bash
pnpm exec tsc --noEmit --incremental false
pnpm exec eslint <변경한-파일>
pnpm exec prettier --check <변경한-파일>
```

`<변경한-파일>`은 실제 검사할 파일 경로로 교체합니다.

전체 검사 전 산출물·복제 소스·임시 파일의 포함 여부를 확인합니다.
현재 TypeScript 설정은 `outputs/` 아래 소스를 포함할 수 있고,
ESLint 제외 목록에는 `outputs/`가 없습니다.

신한 베타 관련 변경에는 기존 오프라인 검증 도구를 사용합니다.

```bash
node scripts/verify-beta-bff.mjs
node scripts/verify-beta-browser.mjs
```

이 검사는 합성 데이터와 대체된 의존성을 사용합니다.
실제 브라우저 동작이나 운영 API 연결 검증을 대신하지 않습니다.

### 신한 UI 합성 환경

신한 UI를 로컬 합성 응답으로 확인할 때는 다음 도구를 사용합니다.

```bash
node scripts/shinhan-beta-local-mock.mjs --dev
```

`--dev` 옵션은 합성 응답 서버와 Next.js 개발 서버를 함께 실행합니다.
기본 로컬 화면 주소는 `http://127.0.0.1:3319`이며,
합성 응답 서버는 `http://127.0.0.1:4319`를 사용합니다.

기존 프로세스와 포트가 충돌하지 않는지 먼저 확인합니다.
이 도구는 로컬 합성 검증용이며, 실제 접수·알림·외부 저장의 성공을
검증한 것으로 해석하지 않습니다.

### 브라우저와 빌드

UI 변경은 개발 서버와 브라우저에서 확인합니다.
검사 범위와 결과를 기록하고, 모의 검증·실제 API 검증·운영 검증을 구분합니다.

필요한 경우 로컬 프로덕션 빌드와 실행을 확인합니다.

```bash
pnpm build
pnpm start
```

로컬 빌드·실행은 배포를 의미하지 않습니다.
`pnpm format`은 전체 파일을 수정하므로 변경 범위 밖의 포맷 변경에 주의합니다.

## Git과 배포

독립적인 새 작업은 `dev`를 기준으로 작업 브랜치를 만듭니다.
같은 작업의 후속 수정은 기존 작업 브랜치를 재사용합니다.
사용자가 지정한 작업 브랜치도 사용할 수 있습니다.

```text
dev 기준 작업 브랜치 생성 또는 해당 작업 브랜치 재사용
→ 코드 수정·검증
→ 작업 범위 확인 후 커밋·push
→ dev 대상 PR
→ 사용자 또는 관리자가 검토 후 직접 merge
```

AI는 허용된 작업 브랜치에서 커밋·push와 PR 생성까지 할 수 있습니다.
`main`·`dev` 직접 수정, PR 병합, 배포 명령 실행은 하지 않습니다.

자동 배포는 기존 파이프라인을 따릅니다.
어떤 push·PR·merge가 어느 환경에 연결되는지는 실제 설정에서 확인합니다.
`dev` 병합을 운영 배포 완료로 간주하지 않습니다.

보호 파일과 작업 범위 등 세부 제한은 `AGENTS.md`를 따릅니다.

## Figma 에셋

임시 Figma 에셋 URL은 만료될 수 있으므로 로컬 에셋으로 관리합니다.

```bash
pnpm assets:check
pnpm assets:sync
```

- `assets:check`: 임시 URL 접근 상태 확인. 파일 변경 없음.
- `assets:sync`: `public/figma/`에 저장하고 소스 URL을 로컬 경로로 교체.

만료된 에셋은 해당 Figma 노드에서 다시 내보낸 뒤 동기화합니다.
