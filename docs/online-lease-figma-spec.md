# 집주인 온라인 임대차 계약서 Figma 구현·검증 명세

2026년 12월 13일 확인. [개발 계획](online-lease-development-plan.md)의 화면 인수 기준이다. Figma의 [온라인 임대차 계약 섹션][fig]에서 정상·기타·전문 20개와 예외 7개의 프레임·클릭 연결을 확인했다. 공통 팝업 2개도 조사했다. 레이아웃과 텍스트는 실제 노드, 색상은 바인딩 변수, 반복 요소는 원본 컴포넌트와 인스턴스 override를 기준으로 측정했다. 모바일 본인 정보와 데스크톱 QR 화면은 렌더된 스크린샷도 대조했다. [모바일 본인 정보][m04] · [데스크톱 QR][d07]

## 화면 목록과 문구

**Figma 확인값.** 모바일 M 프레임은 390×844, 데스크톱 D 프레임은 1440×1024다. 표 안의 제목 줄바꿈은 Figma 텍스트에 입력된 개행이다. 01은 진입, 02~07이 화면에 1/6~6/6으로 표시되는 작성 과정이다. 09는 전문을 열었다 돌아오는 화면이다.

| 화면 | 모바일 node-id | 데스크톱 node-id | 제목 | 주요 버튼 |
| --- | --- | --- | --- | --- |
| 01 열람 확인 | [110:967](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-967) | [111:1229](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1229) | 계약을 시작할게요 | 확인하고 계속 |
| 02 주택 주소 | [110:1003](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1003) | [111:1267](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1267) | 계약할 집은<br>어디에 있나요? | 저장하고 다음 |
| 03 임대할 공간 | [110:1057](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1057) | [111:1323](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1323) | 어떤 방을<br>임대하시나요? | 저장하고 다음 |
| 03-B 기타 공간·시설 | [113:1693](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=113-1693) | [113:1816](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=113-1816) | 어떤 방을<br>임대하시나요? | 저장하고 다음 |
| 04 집주인 정보 | [110:1171](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1171) | [111:1439](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1439) | 본인 정보를<br>입력해 주세요 | 저장하고 다음 |
| 05 지급 계좌 | [110:1227](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1227) | [111:1497](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1497) | 임대료를 받을<br>계좌를 알려주세요 | 계약서 확인하기 |
| 06 검토·동의 | [110:1283](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1283) | [111:1555](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1555) | 계약 내용을<br>확인해 주세요 | 문자 인증 시작 |
| 09 전문 보기 | [112:1631](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=112-1631) | [112:1718](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=112-1718) | 주택 일부 임대차 및<br>조건부 전대 동의 계약서 | 확인하고 돌아가기 |
| 07 문자 인증·체결 | [110:1365](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1365) | [111:1639](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1639) | 모바일 인증코드를 문자로<br>보내 주세요<br>데스크톱 휴대폰으로 QR을 스캔해 주세요 | 인증 확인 |
| 08 체결 완료 | [110:1417](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1417) | [111:1693](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1693) | 계약이<br>완료되었어요 | 계약서 받기 |

**구현에 반영할 결정.** M/D03-B 원본은 ‘기타’ 카드 아래 ‘기타 공간·시설 이름’ 한 칸을 보여 준다. 제품에서는 이 칸의 라벨을 ‘기타’로 쓰고 공간·시설을 자유롭게 입력받는다. 카드 선택·해제, 입력란의 배치와 크기는 시안을 따른다. M/D04의 연락처 입력은 기존 디자인의 문구·배치를 사용한다. [기타 선택][other] · [본인 정보][m04]

**12월 14일 문자 인증 결정.** 모바일·데스크톱의 기본 화면(M/D07)과 수신 대기 화면(E3)은 ‘문자 앱을 열 수 없나요?’를 접은 상태로 연다. 안내를 펼치면 ‘받는 번호’와 ‘인증코드’, ‘받는 번호 복사’와 ‘코드 복사’ 버튼이 보인다. 안내를 닫거나 기본·대기 화면을 오가면 다시 숨긴다. 기본 화면의 모바일 ‘문자 앱 열기’와 데스크톱 QR은 바로 사용할 수 있다. [모바일 기본](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1365) · [데스크톱 기본][d07] · [수신 대기](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1841)

**Figma 확인값.** 아래 예외 원본은 모두 모바일 390×844다. 데스크톱 예외 전용 프레임은 해당 섹션에서 확인되지 않아 데스크톱 공통 카드에 같은 상태를 적용한 뒤 디자인 리뷰에서 대조한다.

| 상태 | node-id | 제목 | 주요 버튼 | 실제 동작 검증 |
| --- | --- | --- | --- | --- |
| E1 열람 확인 실패 | [111:1752](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1752) | 번호를 다시<br>확인해 주세요 | 다시 확인 | 401 응답만으로 오입력·만료·폐기를 단정하지 않는다. 재입력과 문의를 제공한다. |
| E2 입력 오류 | [111:1788](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1788) | 주택 주소를<br>확인해 주세요 | 저장하고 다음 | 저장 실패 시 해당 필드로 포커스를 옮기고 나머지 입력은 유지한다. |
| E3 인증 문자 수신 대기 | [111:1841](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1841) | 아직 문자가<br>확인되지 않았어요 | 다시 확인 | 202 waiting과 nextCheckAt에 연결한다. 업체 장애는 별도 상태다. |
| E4 인증코드 만료 | [111:1891](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1891) | 인증코드 사용 시간이<br>지났어요 | 새 코드 받기 | 410 만료·폐기 원인을 확인한다. 문서가 바뀐 경우 검토로 돌아간다. |
| E5 PDF 준비 중 | [111:1940](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1940) | 계약이<br>완료되었어요 | 준비 상태 확인 | 체결 완료 문구를 유지하고 결과를 다시 읽는다. ready에서 다운로드를 연다. |
| E6 링크 만료 | [111:1975](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1975) | 링크 사용 기간이<br>지났어요 | 새 링크 요청 | 재발급 주체는 관리자다. 연결할 문의 경로를 확정해야 한다. |
| E7 인증 요청 제한 | [111:2007](https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-2007) | 잠시 진행이<br>중단되었어요 | 인증 화면으로 돌아가기 | 429 제한과 공급자 일시 장애를 구분한다. 응답에 해제 시각이 없는 제한에는 임의로 초를 표시하지 않는다. |

**팝업과 전환.** M/D02 주소 검색은 390×460 오버레이를 열고 주소 선택이 닫기 동작이다. M03의 ‘기타’는 03-B로, 검토의 ‘계약서 전체 보기’는 09로, ‘입력 정보 수정’은 02로 연결된다. 09에서 ‘확인하고 돌아가기’만 표시되고 이전 버튼 레이어는 숨겨져 있다. M07의 ‘문자 앱 열기’는 프로토타입에서 390×390 문자 작성 예시를 열지만 제품에서는 실제 OS 문자 앱에서 전송한다. M/D08의 ‘계약서 받기’ 시안 연결은 전문 보기이며 제품에서는 준비된 PDF를 내려받는다. 문서 보기와 파일 수신을 각각 검증한다. [주소 검색][popup-address] · [문자 작성 예시][popup-sms] · [화면 흐름 규칙][rules] · [서명 API][api-sign] · [PDF API][api-pdf]

## 레이아웃 실측과 구현 기준

단위는 Figma px이다. 화면 안 버튼과 텍스트를 좌표로 고정할 필요 없이 아래 Auto Layout 관계로 기준 프레임을 재현할 수 있다. `Fill`은 부모의 여유 공간, `Hug`는 내용 크기, `Fixed`는 노드의 고정 치수다.

| 요소 | Figma 확인값 | 기존 제품 기준 또는 추정값 |
| --- | --- | --- |
| 모바일 바깥 프레임·헤더 | 루트 390×844, 세로 Fixed, 흰색, 네 모서리 20, 안쪽 1px G200, clipping. 헤더 388×72 가로 Fill, 좌우 24, 양끝 배치·수직 중앙. 로고 155×28. | **추정값** 작은 높이에서는 가용 viewport에 맞춰 중앙 본문을 줄인다. 기준 해상도에서 헤더와 CTA가 각각 자기 영역을 차지해야 한다. [M02][m02] |
| 모바일 본문·하단 | 본문 388×670 Fill/Fill, 세로 스크롤, 패딩 위 24·좌우 24·아래 28, 요소 간 20. 내용 폭 340. 하단 388×100, 위아래 20·좌우 24, gap 12. ‘이전’ 80×60 Fixed, 다음 248×60 Fill. 버튼 하나면 340×60. | **기존 제품 기준** 간편 등록 하단의 이전 폭은 96이고 패딩도 다르다. 계약 하단은 이 프레임 치수를 적용한다. **추정값** 안전 영역과 키보드가 생기면 마지막 입력과 CTA가 가려지지 않게 높이를 배분한다. [M02][m02] · [간편 등록 CSS][reg] |
| 데스크톱 본문·카드 | 루트 1440×1024, 배경 G70. 흰 헤더 1440×72, 좌우 64. 아래 영역 1440×952에서 가로 중앙, 위 패딩 24. 흰 카드 560×880, 네 모서리 20, 그림자 없음. 카드 본문 560×780 세로 스크롤, 하단 560×100. 내용 폭 512. | **Figma 확인값** D02 하단 이전·다음은 모두 Fill로 각각 251×60, 249×60, 간격 12. 1버튼은 폭 512. **추정값** 짧은 창에서는 카드 최대 높이를 가용 공간으로 제한한다. [D02][d02] |
| 진행·제목·안내 | 단계명과 분수는 한 줄, 아래까지 gap 8. 바 6개는 가로 Fill, 높이 4, 간격 4, radius 2. 모바일 한 조각 약 53.33. 제목·설명 사이는 12. 안내 박스는 네 모서리 12, 위아래 14·좌우 16, G70. | **기존 제품 기준** 간편 등록의 바는 높이 5·간격 6, 묶음 간격 10이다. 계약 화면에서는 세그먼트 수와 4/4/8을 적용한다. [진행 단계][progress] · [간편 등록 CSS][reg] |
| 입력·선택 카드 | 폼은 세로 흐름, 긴 검토·동의·전문은 본문 안에서 스크롤. 선택 카드 두 열은 Fill, 모바일 각 164×56, 간격 12. 카드 내 좌우 12, 체크와 글자 간격 8. | **추정값** 긴 입력·기타 이름은 줄어들 수 있는 콘텐츠 폭과 줄바꿈을 사용한다. 디자인에 없는 높이에서 입력 내용을 가리는 고정 위치 보정은 피한다. [M03][m03] · [기타 선택][other] |
| 수량 조절·QR | 수량 조절의 내부 바는 M03와 D03 모두 342×80 Fixed이다. 상위 폭은 각각 340, 512다. QR의 회색 영역 512×241, 위아래 16, 내부 흰 정사각형 184×184. | **추정값** 수량 바를 최대 342, 가용 폭 이내로 구현해 모바일의 2px 차이·작은 기기 잘림을 해소한다. 데스크톱에서는 512까지 늘리지 않는다. QR은 정사각형·여백을 유지한다. [숫자 선택][count] · [D07][d07] |
| 오버레이 | 주소 검색은 폭 390, 높이 Hug 460, 패딩 위아래 28·좌우 24, gap 20, radius 20, 안쪽 1px G200. 문자 예시는 폭 390, 높이 Hug 390, 패딩 24, gap 16, radius 20. | **기존 제품 기준** `AddressSearchDialog`는 외부 우편번호 검색을 레이어에 삽입한다. 실제 제공자 목록의 시각 차이는 외부 영역으로 기록하고 바깥 레이어·닫기·포커스 복귀를 비교한다. [주소 팝업][popup-address] · [기존 주소 검색][address] |

**제약과 스크롤.** 측정한 헤더·본문·카드의 Constraints는 수평·수직 MIN이며 배치 자체는 부모의 Auto Layout과 Fill/Fixed로 정해진다. 대표 카드에 min/max 값이 지정돼 있지 않다. 긴 본문만 세로로 움직이고 하단 이동 영역은 별도 형제다. 조사한 화면·컴포넌트 레이어에서 보이는 그림자·blur·비트맵 fill·마스크는 확인되지 않았다. 체크 도형의 내부 배치와 QR 벡터처럼 구성 안에 위치가 고정된 요소가 있다. [모바일 구조][m02] · [데스크톱 구조][d02]

## 타이포그래피와 색상

| 역할 | Figma 확인값 | 구현·검증 |
| --- | --- | --- |
| 화면 제목 | Pretendard Bold 28, 행간 150%인 42, 자간 0%, G900, 좌측·상단 정렬. M02 텍스트 박스 340×84, D02 512×84. D07 제목은 512×42 한 줄. | 원문 개행과 폭에서 생기는 자동 줄바꿈을 구별한다. 표본 제목은 높이 자동·말줄임 꺼짐이다. 같은 너비에서 줄 수가 다르면 로드된 글꼴·굵기, 박스 모델, 행간 순으로 점검한다. [M02][m02] · [D07][d07] |
| 설명과 상태 | 설명 Regular 18/27 G600. 상단 ‘온라인 계약’ Medium 15/22.5 G600. 단계명 SemiBold 16/24 Primary 500, 분수 Medium 16/24 G600. 안내 Regular 16/24 G600. | 소수 행간은 브라우저와 Figma의 반올림을 기록한다. 예를 들어 15/22.5 단일 줄의 Figma 박스 높이는 23이다. |
| 필드·버튼·요약 | 필드 라벨 SemiBold 18/27, 입력값 Regular 20/30. 주요·보조 버튼 글자 SemiBold 20/30. 요약 행은 라벨 Medium 16/24, 값 SemiBold 18/27. 전문 화면 제목 Bold 24/36. 표본의 자간은 모두 0%. | **기존 제품 기준** 전역 Pretendard Variable과 색상 토큰은 재사용한다. 웹의 `text-title-2`는 28px이지만 행간 1.3·자간 −0.01em이므로 계약 제목에 그대로 적용하면 줄높이가 달라진다. [기존 타이포그래피][tokens] |
| 오류·긴 내용 | E1 안내는 G70 바탕과 G600 16/24. E2 ‘상세주소를 입력해 주세요.’는 G900 SemiBold 16/24, 입력상자 테두리는 G200이다. 긴 계약 전문은 스크롤 영역에 들어간다. | 기본 오류 컴포넌트의 빨간색·13px 스타일과 다르다. 화면 전용 안내를 쓰고 필드 연관 설명·포커스로 오류 위치를 알린다. 법적 본문은 서버가 고정한 HTML의 서식과 전체 문장을 우선한다. [E2][e2] · [공통 TextField][field] |

**Figma 확인값.** 대표 화면의 텍스트에는 별도 text style ID가 지정되지 않았고 폰트 속성은 노드에서 직접 읽었다. 색은 `Grayscale/0` #FFFFFF, `Grayscale/G70` #F6F9FC, `Grayscale/G200` #E6EBF3, `Grayscale/G600` #626C7C, `Grayscale/G900` #151D25, `Primary/500` #227DFF, `Primary/Blue100` #E2EEFF에 바인딩되어 있다. 표본의 fill 불투명도는 1이다. **기존 제품 기준** 대응하는 웹 토큰은 `grayscale-0/70/200/600/900`, `primary-500/100`이다. [기존 웹 토큰][tokens]

## 컴포넌트·에셋 재사용 판단

| 요소 | Figma 확인값 | 기존 제품 기준과 적용 |
| --- | --- | --- |
| 주요·보조 CTA | 원본 40:362·40:364는 각각 독립 컴포넌트다. 높이 60, 네 모서리 20. 주요색 Primary 500/흰 글자, 보조는 흰 배경·안쪽 1px G200·G900 글자. 인스턴스에서 Label과 너비, 클릭 연결이 바뀐다. | `BtnCta`의 disabled·loading·버튼 동작을 활용한다. 기본 모바일 높이 48·radius 12와 차이가 있어 간편 등록에 사용한 60·20·20/30 패턴을 적용한다. 이전 버튼 폭은 화면별로 지정한다. [원본 CTA][cta-main] · [BtnCta][cta] · [간편 등록 CSS][reg] |
| 입력 필드·요약 | 109:944의 원본은 342×95. 라벨~입력 사이 8, 상자 높이 60, 안쪽 1px G200, radius 12, 좌우 16. 인스턴스 Label·Value가 달라진다. 109:948의 요약 행은 위아래 10, 라벨 폭 88, 값과 간격 16, 한 줄 높이 47. | 공통 `TextField`는 기본 radius 8·G300, 내부 폰트와 오류 모양도 다르다. 접근성 연결은 살리고 계약용 크기·테두리를 맞춘다. 요약은 긴 값에 따라 높이가 늘게 한다. [원본 필드][field-main] · [요약 행][item] · [TextField][field] |
| 카드와 체크 | 선택·기본 카드는 별도 원본 109:951·109:955. 선택은 Blue100 fill·Primary 500 선, 기본은 흰 fill·G200 선. 카드선 1px inside·radius 12. 내부 Checkbox는 `checked` 또는 `Default`, size 20, disable off. 필수 동의의 원본 109:959는 size 24 checked다. | 공통 `Checkbox`의 20/24는 실제 box 16/18, radius 5, 선 1.5로 대응한다. 아이콘 14 Normal/16 thick에는 흰 벡터의 내부 모양이 다르므로 원본과 맞는 `checkIcon`을 쓴다. 간편 등록 카드 전체 스타일은 높이·테두리색이 달라 계약 카드에 그대로 쓰지 않는다. [선택 카드][selected] · [필수 동의][consent] · [Checkbox][check] |
| 숫자 선택 | 40:372의 Label·Value override가 ‘임대할 방 개수’·예시 수량이다. 회색 바 radius 20, 좌우 16, ± 버튼 48×48, 가운데 수량 SemiBold 28/42다. | 기존 간편 등록의 80px 바·48px 버튼·16px 패딩이 대응한다. 계약의 입력 범위와 버튼 비활성 경계는 계약 도메인에서 처리한다. [원본 카운터][count] · [간편 등록 CSS][reg] |
| 로고·벡터 | 40:342 ‘Brand / HomeTogether’ 인스턴스는 155×28. 심볼은 28×28, 선형 그라데이션 #579CFF → #227DFF, 워드마크 G800. 카드 체크는 14px 영역 안 흰 도형 약 8.92×6.30, 동의 체크는 16px 안 약 10.73×7.73이다. 두 흰 도형은 채움 경로다. | `public/images/logos/logo-m.svg`의 viewBox 155×28·심볼 28·그라데이션 양 끝 색·워드마크색이 대응한다. 비율과 내부 여백을 유지한다. 기본 Material Symbols 체크와 회색 SVG는 색·도형·여백이 달라 원본과 겹쳐 확인한다. [브랜드 원본][brand] · [제품 로고][logo] |
| QR·직인·원본 | D07 QR 흰 바탕 184×184, 시안 안 어두운 도형 약 139.39×139.39, 사방 여백 약 22.30. 배치 확인용 벡터다. | 실서비스는 현재 시도에 대해 옥토모가 반환한 PNG를 자르지 않고 표시한다. 코드 패턴 diff 대신 표시 크기·여백·실기기 스캔을 확인한다. 회사 직인은 서버 서명 HTML·PDF 안의 원본을 표시한다. [QR 시안][d07] · [서명 API][api-sign] |

## 상태와 아직 정해지지 않은 값

| 항목 | Figma 확인값 | 기존 제품 기준 · 추정값 |
| --- | --- | --- |
| 기본·선택·비활성 | M03 선택/기본 카드와 03-B 기타 입력, M06 체크된 두 항목을 확인했다. 체크박스 원본에는 Default/checked/부분선택, 20/24/32, disable on/off가 있다. 흐름 주석은 입력값과 동의를 예시 상태라고 명시한다. | 실제 첫 진입은 공간·시설·동의 미선택이다. 제출 중에는 중복 동작을 막고 기다리는 상태를 알린다. 진행 버튼 비활성 사유와 필드 오류가 키보드·보조기술에서도 인식돼야 한다. [흐름 주석][rules] |
| hover·focus·active·loading | 조사한 섹션의 프로토타입 트리거는 ON_CLICK이다. 화면별 hover·focus·pressed·로딩 전용 프레임이나 전환 시간은 확인되지 않았다. | **기존 제품 기준** `BtnCta`의 hover·loading·disabled, 간편 등록의 focus-visible 2px/offset 3px를 출발점으로 쓴다. **추정값** pressed·처리 중 문구는 실제 상태와 접근성을 갖춘 뒤 디자인 리뷰에서 기록한다. [버튼 상태][cta] · [기존 포커스][reg] |
| 비어 있음·열림·닫힘 | M02의 주소 검색 열림과 선택 후 닫기가 명시돼 있다. 은행 목록의 열림, 검색 결과 없음, 새 입력 초안, 업체 503·PDF 재처리 중 전용 프레임은 없다. | **기존 제품 기준** 주소 검색 실패·닫기, 모달 포커스 처리를 참고한다. **추정값** 빈 입력·검색 실패·저장 재시도·담당자 문의 상태를 설계하고 별도 캡처한다. 안내를 받아야 할 대상과 재시도 가능 여부는 서버 상태를 따른다. |
| 반응형·긴 문구 | 기준 폭은 390·1440이다. 중간 breakpoint, 데스크톱 E1~E7, 모바일 키보드가 열린 상태와 긴 실데이터의 기준 이미지는 없다. | **추정값** 기존 간편 등록의 768px 전환점을 후보로 767/768 양쪽에서 검증한다. 모바일 URL을 열린 기기에서 문자로 보낼 수 있는지와 화면 폭은 따로 확인한다. 소형 창의 제어 방식·카드 높이는 기기 확인 뒤 확정한다. [간편 등록 CSS][reg] |
| 시안에 추가되는 입력 | M/D04에는 집주인 주소 입력란의 배치가 없다. | **추정값** 집주인 주소는 기존 입력 필드 패턴으로 배치한 뒤 디자인 리뷰에서 확인한다. [개발 계획의 기획·API 차이](online-lease-development-plan.md) |

## 실제 브라우저 비교 절차와 완료 보고

1. **비교 환경을 맞춘다.** 구현된 웹을 390×844, 1440×1024 CSS viewport와 브라우저 확대율 100%에서 연다. 디바이스 픽셀 비율을 기록하고 같은 해상도로 Figma 원본과 캡처한다. 브라우저의 실제 렌더 폰트가 Pretendard인지, 폰트·이미지 로드가 끝났는지 확인한다. 기준 데이터는 시안과 같은 합성값으로 고정한다. 긴 주소·특약이나 수정된 동의문은 별도 케이스로 비교한다.
2. **화면 상태를 고정한다.** 정상 20개·오류 7개·팝업의 열림/닫힘을 각각 해당 프레임과 맞춘다. 선택값, 스크롤 시작/끝, 활성 버튼, QR 크기, 타이머 시각을 맞춘다. 먼저 전체 구조·크기·정렬·주요 여백, 다음에 텍스트·줄바꿈, 그다음 이미지·아이콘·crop, 색·선·radius·효과, 마지막으로 간격·기준선을 대조한다.
3. **겹쳐 보고 원인을 좁힌다.** 같은 CSS 크기로 정렬한 Figma/브라우저 이미지를 반투명 오버레이하거나 diff한다. 위치·박스 크기는 DevTools의 실측값도 남긴다. QR 패턴·시간처럼 런타임에 바뀌는 영역과 글자 가장자리 안티앨리어싱은 따로 비교한다. 줄이 어긋나면 폰트·굵기·내용 폭·행간·자간·테두리와 아이콘 내부 여백부터 점검한다. 수정 후 같은 데이터·위치·상태로 다시 캡처한다.
4. **두 기준 사이와 실제 기기를 확인한다.** 360px, 767/768px, 1024px 폭, 낮은 화면, 긴 이름·주소·특약, 글자 확대에서 가로 넘침·겹침·잘림을 확인한다. 포커스 이동·체크·버튼·뒤로가기·오버레이 닫기와 복귀를 검증한다. iOS/Android와 카카오 인앱에서 키보드와 하단 CTA, 문자 앱 전환·복귀, PDF 열기/저장을 확인한다. 데스크톱은 등록 휴대폰으로 QR을 읽은 뒤 같은 PC 화면에서 수신 확인한다.
5. **결과를 남긴다.** PR별로 아래 항목을 채운다. 설계상 차이는 합의 근거, 렌더링 차이는 브라우저·폰트·DPR과 관찰값, 구현 문제는 수정 전후 이미지를 남긴다. 타입 검사·lint·빌드는 코드 검증에, 화면 비교 결과는 브라우저 검증에 각각 기록한다. [고객 웹 검증 가이드][guide]

### 2026년 12월 14일 브라우저 검증

고객 웹 `feat/online-lease-web@e3e1ae9`의 프로덕션 빌드를 로컬 모의 계약 API에 연결했다. Chromium에서 확대율 100%, DPR 1, Pretendard 로딩 완료 후 34장을 캡처했다. 아래 비교표는 각 쌍의 왼쪽이 Figma 원본, 오른쪽이 실제 브라우저다. 정상 화면은 위에서부터 행별로 01, 02, 03, 03-B, 04, 05, 06, 09, 07, 08 순서다.

| 프레임과 환경 | 브라우저에서 확인한 결과 | 비교 자료 |
| --- | --- | --- |
| M01~09와 M03-B · 390×844 | 첫 화면의 헤더 높이 72px, 로고 155×28px, 번호 입력 340×60px, 하단 버튼 영역 높이 100px을 실측했다. 본문을 스크롤할 때 하단 버튼은 제자리에 있다. ‘기타’를 선택한 뒤 아래로 내려 자유입력 한 칸에 작성했다. | [모바일 10개 화면](online-lease-qa/mobile-compare.png) · [스크롤 후 기타 입력](online-lease-qa/mobile-03b-lower.png) |
| D01~09와 D03-B · 1440×1024 | 헤더 높이 72px, 첫 화면 본문 시작점 (440, 96), 카드 폭 560px, 입력 512×60px을 실측했다. D07에서 QR 발급 실패 후 같은 코드의 QR을 다시 표시했고, 코드 발급 건수도 한 건이었다. | [데스크톱 10개 화면](online-lease-qa/desktop-compare.png) |
| E1~E7 · 390×844 | 번호 불일치, 상세주소 누락, 문자 대기·만료, PDF 준비 중, 유효하지 않은 링크, 코드 발급 제한을 각각 확인했다. E2의 오류 입력 표시, E3의 타이머·버튼 간격을 조정하고 다시 비교했다. | [예외 7개 화면](online-lease-qa/error-compare.png) |
| 긴 방 설명 · 너비 360/767/768/1024px | 저장된 긴 문구가 있는 검토 화면에서 본문 가로 넘침이 없었다. 767px과 768px에서 모바일·데스크톱 레이아웃 전환도 확인했다. | 기준 프레임 사이의 구현 검증 |

**계약 데이터와 화면 차이**

- M/D04의 연락처 라벨과 안내는 시안을 따른다. 별도 집주인 주소는 서버 필수값이어서 같은 입력 패턴으로 추가했다. 등록번호와 다른 연락처를 저장한 후 원본에는 새 연락처, 인증 안내에는 등록번호 끝 네 자리가 표시됐다.
- M/D06의 공동사용 값에는 시험 입력 ‘베란다, 건조기’가 포함되어 모바일에서 한 줄 더 차지한다. M/D08의 전체 주택 주소도 길이에 맞춰 줄바꿈된다. M/D09는 API `bcc292f`의 렌더러·서버 양식으로 만든 보호된 HTML을 그대로 표시한다. 본문 안쪽 여백, 서체, 조항 배열이 시안의 요약형 전문과 다르다. ‘공동사용’에 자유입력 한 번, ‘사용 시설’에 세탁기가 기재됐고 시험 PDF 다운로드 결과가 제공한 파일과 일치했다.
- M/D07과 E3의 QR 패턴 및 잔여 시간은 해당 시도의 값이다. E1과 E6은 서버가 번호 불일치·링크 만료 등을 구별해 주지 않는 경우에 맞춰 원인 단정 없이 번호·링크 재확인과 담당자 문의를 제공한다. E5에 문의 링크를 추가했다. E7의 문의 문구도 같은 곳에 연결된다.

**동작과 남은 확인**

주소 검색 대화상자를 키보드로 열고 닫으면 검색 버튼으로 포커스가 돌아왔다. 시험 주소 선택 후 상세주소 오류와 재입력을 확인했다. 저장 충돌, 새로고침 후 같은 서명 시도 복원, 수신 대기 후 수동 확인, 사본 링크 별도 열람, PDF 준비·실패 후 재시도도 통과했다. 주소 공급자의 검색 결과는 모의 응답을 사용했다.

실제 단말의 문자 작성기와 카카오 인앱 복귀, 휴대폰 카메라의 QR 인식, 실제 수신·체결을 거친 PDF 워커 결과는 개발 환경 시험으로 남아 있다. 운영은 담당자 문의에 연결한 기존 홈투게더 카카오 채널이 계약 문의를 받는지 확인한다.

[fig]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=97-909
[rules]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=126-1867
[m02]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1003
[m03]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1057
[m04]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1171
[d02]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1267
[d07]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1639
[e2]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=111-1788
[other]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=113-1693
[popup-address]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=113-1939
[popup-sms]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=132-1887
[progress]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=110-1024
[field-main]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=109-944
[item]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=109-948
[selected]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=109-951
[consent]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=109-959
[brand]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=40-342
[cta-main]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=40-362
[count]: https://www.figma.com/design/pLXWNjH0GrptafZ7XpmVYs?node-id=40-372
[tokens]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/app/globals.css
[reg]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/features/register-room/ui/room-registration.module.css
[cta]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/shared/ui/btn-cta/btn-cta.tsx
[field]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/shared/ui/text-field/text-field.tsx
[check]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/shared/ui/checkbox/checkbox.tsx
[address]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/src/shared/ui/address-search-dialog/address-search-dialog.tsx
[logo]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/public/images/logos/logo-m.svg
[guide]: https://github.com/hometogether-kr/hometgr-client/blob/1621cf010cd21e1c297340fe8241b48728169558/docs/development-guide.md
[api-sign]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-signing.md
[api-pdf]: https://github.com/hometogether-kr/api/blob/bcc292f82db5b3bd1acef479374359377b7fb484/docs/host-contract-pdf.md
