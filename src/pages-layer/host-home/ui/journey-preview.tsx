import Image from "next/image";

import { HOST_MENU } from "@/shared/config";

// Each scene follows the 620 × 544 design. Container units keep the illustration independent of the viewport.
const previews = [Upload, Neighborhood, Applicant, Visit, Contract, Settlement];
type PreviewImageProps = { unoptimized: boolean };

export function JourneyPreview({ index, unoptimized }: { index: number } & PreviewImageProps) {
  const Scene = previews[index];
  return (
    <div
      aria-hidden="true"
      className="[container-type:inline-size] mx-auto w-full max-w-[620px] tracking-normal"
    >
      <Scene unoptimized={unoptimized} />
    </div>
  );
}
function Menu() {
  return (
    <div className="relative flex h-[10.323cqw] w-[100cqw] flex-col items-center justify-center overflow-clip rounded-tl-[3.548cqw] rounded-tr-[3.548cqw]">
      <div className="relative flex h-[10.323cqw] w-[100cqw] shrink-0 items-center justify-between bg-white px-[4.516cqw]">
        <div className="relative h-[3.871cqw] w-[21.665cqw] shrink-0">
          <Image
            alt=""
            src="/images/host-web/menu-logo.svg"
            fill
            unoptimized
            className="object-fill"
          />
        </div>
        <div className="relative flex h-[10.323cqw] shrink-0 items-center gap-[4.194cqw]">
          <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.871cqw] font-bold tracking-[-0.01cqw] whitespace-nowrap text-[#227dff]">
            서비스 소개
          </div>
          <div className="relative flex h-[7.097cqw] shrink-0 items-center gap-[0.645cqw]">
            <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.871cqw] font-semibold tracking-[-0.01cqw] whitespace-nowrap text-[#2e3b49]">
              {HOST_MENU.label}
            </div>
            <div className="relative flex size-[2.581cqw] shrink-0 items-center justify-center">
              <div className="relative flex size-[2.581cqw] shrink-0 flex-col items-center justify-center">
                <Image
                  alt=""
                  src="/images/host-web/down.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
          <div className="relative flex h-[7.097cqw] shrink-0 items-center gap-[0.645cqw]">
            <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.871cqw] font-semibold tracking-[-0.01cqw] whitespace-nowrap text-[#2e3b49]">
              방 찾기
            </div>
            <div className="relative flex size-[2.581cqw] shrink-0 items-center justify-center">
              <div className="relative flex size-[2.581cqw] shrink-0 flex-col items-center justify-center">
                <Image
                  alt=""
                  src="/images/host-web/down.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="relative shrink-0 text-[length:2.258cqw] leading-[3.387cqw] font-medium tracking-[-0.009cqw] whitespace-nowrap text-[#485361]">
          고객센터
        </div>
        <div className="absolute top-[10.161cqw] left-0 h-px w-[100cqw] bg-[#e6ebf3]" />
      </div>
    </div>
  );
}
function Settlement() {
  return (
    <div className="relative flex h-[87.742cqw] w-[100cqw] flex-col items-center rounded-[3.548cqw] border border-[#e6ebf3] bg-[#f6f9fc] shadow-[0cqw_0.323cqw_0.806cqw_#13294e0a,0cqw_3.226cqw_5cqw_#13294e21]">
      <Menu />
      <div className="relative flex h-[77.419cqw] w-[100cqw] shrink-0 flex-col items-center justify-center gap-[3.387cqw]">
        <div className="relative flex h-[7.097cqw] w-[82.903cqw] shrink-0 items-center justify-between">
          <div className="relative shrink-0 text-[length:4.516cqw] leading-[6.29cqw] font-bold tracking-[-0.117cqw] whitespace-nowrap text-[#151d25]">
            정산 관리
          </div>
          <div className="relative flex h-[6.129cqw] w-[17.097cqw] shrink-0 items-center justify-center gap-[0.968cqw] rounded-[1.452cqw] border border-[#ccd5e3] bg-white">
            <div className="relative shrink-0 text-[length:2.419cqw] leading-[3.387cqw] font-medium tracking-[-0.041cqw] whitespace-nowrap text-[#485361]">
              매물 변경
            </div>
            <div className="relative flex size-[2.581cqw] shrink-0 items-center justify-center">
              <div className="relative flex size-[2.581cqw] shrink-0 flex-col items-center justify-center">
                <Image
                  alt=""
                  src="/images/host-web/expand.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="relative flex h-[55.484cqw] w-[82.903cqw] shrink-0 flex-col items-center justify-center gap-[4.839cqw] rounded-[3.871cqw] border border-[#227dff] bg-white shadow-[0cqw_1.613cqw_2.742cqw_#13294e17]">
          <div className="relative flex w-[71.935cqw] shrink-0 items-center justify-between whitespace-nowrap">
            <div className="relative shrink-0 text-[length:3.871cqw] leading-[5.484cqw] font-bold tracking-[-0.097cqw] text-[#151d25]">
              이번달 정산금
            </div>
            <div className="relative shrink-0 text-[length:2.419cqw] leading-[3.871cqw] font-semibold tracking-[-0.029cqw] text-[#626c7c]">
              2026.12.15 ~ 2027.01.14, 1개월분
            </div>
          </div>
          <div className="relative flex w-[71.935cqw] shrink-0 flex-col items-start gap-[1.935cqw] whitespace-nowrap">
            <div className="relative flex w-[71.935cqw] shrink-0 items-center justify-between">
              <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-semibold tracking-[-0.047cqw] text-[#485361]">
                월세
              </div>
              <div className="relative flex shrink-0 items-center gap-[0.645cqw] text-[#227dff]">
                <div className="relative shrink-0 text-[length:3.065cqw] leading-[4.194cqw] font-bold tracking-[-0.043cqw]">
                  500,000
                </div>
                <div className="relative shrink-0 text-[length:2.742cqw] leading-[3.71cqw] font-medium tracking-[-0.047cqw]">
                  원
                </div>
              </div>
            </div>
            <div className="relative flex w-[71.935cqw] shrink-0 items-center justify-between">
              <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-semibold tracking-[-0.047cqw] text-[#485361]">
                관리비
              </div>
              <div className="relative flex shrink-0 items-center gap-[0.645cqw] text-[#227dff]">
                <div className="relative shrink-0 text-[length:3.065cqw] leading-[4.194cqw] font-bold tracking-[-0.043cqw]">
                  50,000
                </div>
                <div className="relative shrink-0 text-[length:2.742cqw] leading-[3.71cqw] font-medium tracking-[-0.047cqw]">
                  원
                </div>
              </div>
            </div>
          </div>
          <div className="relative flex w-[71.935cqw] shrink-0 flex-col items-start gap-[3.548cqw]">
            <div className="relative flex h-px w-[71.935cqw] shrink-0 items-center justify-between">
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
              <div className="relative h-px w-[1.613cqw] shrink-0 bg-[#ccd5e3]" />
            </div>
            <div className="relative flex w-[71.935cqw] shrink-0 items-center justify-between whitespace-nowrap">
              <div className="relative shrink-0 text-[length:3.871cqw] leading-[5.645cqw] font-bold tracking-[-0.066cqw] text-[#151d25]">
                총 정산금
              </div>
              <div className="relative flex shrink-0 items-center gap-[0.645cqw] text-[#227dff]">
                <div className="relative shrink-0 text-[length:4.677cqw] leading-[6.29cqw] font-bold tracking-[-0.065cqw]">
                  550,000
                </div>
                <div className="relative shrink-0 text-[length:2.742cqw] leading-[3.71cqw] font-medium tracking-[-0.047cqw]">
                  원
                </div>
              </div>
            </div>
          </div>
          <div className="relative flex h-[7.903cqw] w-[71.935cqw] shrink-0 items-center justify-center rounded-[1.935cqw] bg-[#227dff]">
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-white">
              납부 내역
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Contract({ unoptimized }: PreviewImageProps) {
  return (
    <div className="relative flex h-[87.742cqw] w-[100cqw] flex-col items-center rounded-[3.548cqw] border border-[#e6ebf3] bg-[#f6f9fc] shadow-[0cqw_0.323cqw_0.806cqw_#13294e0a,0cqw_3.226cqw_5cqw_#13294e21]">
      <Menu />
      <div className="relative flex h-[77.419cqw] w-[100cqw] shrink-0 flex-col items-center justify-center">
        <div className="relative flex h-[68.065cqw] w-[89.355cqw] shrink-0 flex-col items-center justify-center gap-[4.516cqw] rounded-[3.548cqw] bg-white shadow-[0cqw_1.29cqw_2.581cqw_#13294e17]">
          <div className="relative h-[24.194cqw] w-[28.387cqw] shrink-0">
            <Image
              alt=""
              unoptimized={unoptimized}
              src="/images/host-web/celebrate.png"
              width={300}
              height={300}
              className="absolute inset-0 size-full max-w-none object-contain"
            />
          </div>
          <div className="relative flex shrink-0 flex-col items-center gap-[1.935cqw] whitespace-nowrap">
            <div className="relative shrink-0 text-[length:4.839cqw] leading-[6.452cqw] font-bold tracking-[-0.111cqw] text-[#151d25]">
              입주가 확정되었습니다
            </div>
            <div className="relative shrink-0 text-center text-[length:2.742cqw] leading-[0] font-medium tracking-[-0.041cqw] text-[#485361]">
              <div className="mb-0 leading-[4.194cqw]">새로운 주거 경험의 시작을 축하드립니다.</div>
              <div className="leading-[4.194cqw]">
                모든 계약 절차가 성공적으로 마무리되었습니다.
              </div>
            </div>
          </div>
          <div className="relative flex h-[8.387cqw] shrink-0 items-center gap-[1.935cqw]">
            <div className="relative flex h-[7.903cqw] w-[36.774cqw] shrink-0 items-center justify-center rounded-[1.935cqw] border border-[#227dff] bg-white">
              <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-[#227dff]">
                계약 관리로 돌아가기
              </div>
            </div>
            <div className="relative flex h-[7.903cqw] w-[36.774cqw] shrink-0 items-center justify-center rounded-[1.935cqw] bg-[#227dff]">
              <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-white">
                정산 관리로 이동
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Visit() {
  return (
    <div className="relative flex h-[87.742cqw] w-[100cqw] flex-col items-center rounded-[3.548cqw] border border-[#e6ebf3] bg-[#f6f9fc] shadow-[0cqw_0.323cqw_0.806cqw_#13294e0a,0cqw_3.226cqw_5cqw_#13294e21]">
      <Menu />
      <div className="relative flex h-[77.419cqw] w-[100cqw] shrink-0 flex-col items-center justify-center gap-[2.903cqw]">
        <div className="relative flex h-[54.839cqw] w-[90.968cqw] shrink-0 flex-col items-center justify-center gap-[1.613cqw] rounded-[3.548cqw] bg-white shadow-[0cqw_0.645cqw_1.774cqw_#13294e0d]">
          <div className="relative flex h-[7.419cqw] w-[81.935cqw] shrink-0 items-center gap-[1.935cqw]">
            <div className="relative flex size-[6.129cqw] shrink-0 items-center justify-center rounded-[15.968cqw] bg-[#e2eeff]">
              <div className="relative flex size-[3.71cqw] shrink-0 items-center justify-center">
                <div className="relative size-[3.71cqw] shrink-0">
                  <Image
                    alt=""
                    src="/images/host-web/calendar.svg"
                    fill
                    unoptimized
                    className="object-fill"
                  />
                </div>
              </div>
            </div>
            <div className="relative shrink-0 text-[length:3.871cqw] leading-[5.161cqw] font-bold tracking-[-0.093cqw] whitespace-nowrap text-[#151d25]">
              되는 시간을 선택해주세요
            </div>
          </div>
          <div className="relative flex h-[11.613cqw] w-[81.935cqw] shrink-0 items-center justify-between rounded-[2.258cqw] border-[0.242cqw] border-[#227dff] bg-[#e2eeff] px-[3.548cqw]">
            <div className="relative flex shrink-0 flex-col items-start gap-[0.484cqw] whitespace-nowrap text-[#1c6be3]">
              <div className="relative shrink-0 text-[length:3.065cqw] leading-[4.032cqw] font-bold tracking-[-0.052cqw]">
                7월 23일 목요일
              </div>
              <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.387cqw] font-medium tracking-[-0.044cqw]">
                오후 2:00
              </div>
            </div>
          </div>
          <div className="relative flex h-[11.613cqw] w-[81.935cqw] shrink-0 items-center justify-between rounded-[2.258cqw] border border-[#ccd5e3] bg-white px-[3.548cqw]">
            <div className="relative flex shrink-0 flex-col items-start gap-[0.484cqw] whitespace-nowrap text-[#2e3b49]">
              <div className="relative shrink-0 text-[length:3.065cqw] leading-[4.032cqw] font-bold tracking-[-0.052cqw]">
                7월 24일 금요일
              </div>
              <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.387cqw] font-medium tracking-[-0.044cqw]">
                오전 11:00
              </div>
            </div>
          </div>
          <div className="relative flex h-[11.613cqw] w-[81.935cqw] shrink-0 items-center justify-between rounded-[2.258cqw] border border-[#ccd5e3] bg-white px-[3.548cqw] whitespace-nowrap">
            <div className="relative flex shrink-0 flex-col items-start gap-[0.484cqw] text-[#a5afbf]">
              <div className="relative shrink-0 text-[length:3.065cqw] leading-[4.032cqw] font-bold tracking-[-0.052cqw] line-through decoration-solid decoration-from-font [text-decoration-skip-ink:none] [text-underline-position:from-font]">
                7월 25일 토요일
              </div>
              <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.387cqw] font-medium tracking-[-0.044cqw] line-through decoration-solid decoration-from-font [text-decoration-skip-ink:none] [text-underline-position:from-font]">
                오후 3:00
              </div>
            </div>
            <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.548cqw] font-medium tracking-[-0.044cqw] text-[#f03e3e]">
              마감됨
            </div>
          </div>
        </div>
        <div className="relative flex h-[8.065cqw] w-[81.935cqw] shrink-0 items-center justify-center gap-[2.258cqw]">
          <div className="relative flex h-[7.903cqw] w-[39.839cqw] shrink-0 items-center justify-center rounded-[1.935cqw] bg-[#151d25]">
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-white">
              거절할래요
            </div>
          </div>
          <div className="relative flex h-[7.903cqw] w-[39.839cqw] shrink-0 items-center justify-center rounded-[1.935cqw] bg-[#227dff]">
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-white">
              시간 확정
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Applicant({ unoptimized }: PreviewImageProps) {
  return (
    <div className="relative flex h-[87.742cqw] w-[100cqw] flex-col items-center rounded-[3.548cqw] border border-[#e6ebf3] bg-[#f6f9fc] shadow-[0cqw_0.323cqw_0.806cqw_#13294e0a,0cqw_3.226cqw_5cqw_#13294e21]">
      <Menu />
      <div className="relative flex h-[77.419cqw] w-[100cqw] shrink-0 flex-col items-center justify-center">
        <div className="absolute top-[16.29cqw] left-[2.581cqw] flex h-[44.839cqw] w-[30.323cqw] flex-col items-center justify-center gap-[2.581cqw] rounded-[2.903cqw] bg-white opacity-73 shadow-[0cqw_0.806cqw_2.177cqw_#13294e14]">
          <div className="relative size-[18.71cqw] shrink-0">
            <Image
              alt=""
              src="/images/host-web/profile.svg"
              fill
              unoptimized
              className="object-fill"
            />
          </div>
          <div className="relative shrink-0 text-[length:2.903cqw] leading-[4.194cqw] font-bold tracking-[-0.049cqw] whitespace-nowrap text-[#a5afbf]">
            후보 B
          </div>
          <div className="relative shrink-0 text-[length:2.742cqw] leading-[3.871cqw] font-semibold tracking-[-0.047cqw] whitespace-nowrap text-[#a5afbf]">
            서울여자대학교
          </div>
        </div>
        <div className="absolute top-[16.29cqw] left-[67.097cqw] flex h-[44.839cqw] w-[30.323cqw] flex-col items-center justify-center gap-[2.581cqw] rounded-[2.903cqw] bg-white opacity-73 shadow-[0cqw_0.806cqw_2.177cqw_#13294e14]">
          <div className="relative size-[18.71cqw] shrink-0">
            <Image
              alt=""
              src="/images/host-web/profile.svg"
              fill
              unoptimized
              className="object-fill"
            />
          </div>
          <div className="relative shrink-0 text-[length:2.903cqw] leading-[4.194cqw] font-bold tracking-[-0.049cqw] whitespace-nowrap text-[#a5afbf]">
            후보 C
          </div>
          <div className="relative shrink-0 text-[length:2.742cqw] leading-[3.871cqw] font-semibold tracking-[-0.047cqw] whitespace-nowrap text-[#a5afbf]">
            광운대학교
          </div>
        </div>
        <div className="relative flex h-[65.161cqw] w-[43.226cqw] shrink-0 flex-col items-center justify-center gap-[2.581cqw] rounded-[3.548cqw] bg-white shadow-[0cqw_0.323cqw_0.726cqw_#13294e0a,0cqw_1.613cqw_4.194cqw_#13294e24]">
          <div className="relative flex h-[5.161cqw] w-[29.355cqw] shrink-0 items-center justify-center rounded-[16.129cqw] bg-[#e6f3e7]">
            <div className="relative shrink-0 text-[length:2.419cqw] leading-[3.548cqw] font-bold tracking-[-0.041cqw] whitespace-nowrap text-[#0b8021]">
              신원 검증 완료
            </div>
          </div>
          <div className="relative size-[25.161cqw] shrink-0">
            <div className="absolute inset-0 overflow-hidden">
              <Image
                alt=""
                unoptimized={unoptimized}
                src="/images/host-web/candidate.png"
                width={758}
                height={623}
                className="absolute top-[-114.74%] left-[-191.67%] h-[399.36%] w-[485.9%] max-w-none"
              />
            </div>
          </div>
          <div className="relative flex shrink-0 flex-col items-center justify-center gap-[0.806cqw] whitespace-nowrap">
            <div className="relative shrink-0 text-[length:3.226cqw] leading-[4.516cqw] font-bold tracking-[-0.055cqw] text-[#227dff]">
              후보 A
            </div>
            <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.387cqw] font-medium tracking-[-0.044cqw] text-[#626c7c]">
              23세
            </div>
            <div className="relative shrink-0 text-[length:3.71cqw] leading-[5.161cqw] font-bold tracking-[-0.093cqw] text-[#151d25]">
              서울과학기술대학교
            </div>
          </div>
          <div className="relative flex h-[7.419cqw] w-[34.839cqw] shrink-0 items-center justify-center rounded-[1.935cqw] bg-[#227dff]">
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-white">
              만나보고 싶어요
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Neighborhood({ unoptimized }: PreviewImageProps) {
  return (
    <div className="relative flex h-[87.742cqw] w-[100cqw] flex-col items-center rounded-[3.548cqw] border border-[#e6ebf3] bg-white shadow-[0cqw_0.323cqw_0.806cqw_#13294e0a,0cqw_3.226cqw_5cqw_#13294e21]">
      <Menu />
      <div className="relative flex h-[77.419cqw] w-[100cqw] shrink-0 flex-col items-start px-[4.839cqw] py-[3.226cqw]">
        <div className="relative flex h-[6.452cqw] w-[90.323cqw] shrink-0 items-center justify-between">
          <div className="relative shrink-0 text-[length:4.516cqw] leading-[6.29cqw] font-bold tracking-[-0.117cqw] whitespace-nowrap text-[#151d25]">
            지역별 매물
          </div>
          <div className="relative flex h-[6.129cqw] shrink-0 items-center gap-[2.903cqw]">
            <div className="relative flex h-[5.161cqw] w-[8.387cqw] shrink-0 flex-col items-center justify-center">
              <div className="relative shrink-0 text-[length:2.903cqw] leading-[4.194cqw] font-bold tracking-[-0.049cqw] whitespace-nowrap text-[#151d25]">
                노원구
              </div>
              <div className="absolute top-[4.839cqw] left-[0.242cqw] h-[0.323cqw] w-[7.903cqw] bg-[#151d25]" />
            </div>
            <div className="relative flex h-[5.161cqw] w-[8.387cqw] shrink-0 flex-col items-center justify-center">
              <div className="relative shrink-0 text-[length:2.903cqw] leading-[4.194cqw] font-bold tracking-[-0.049cqw] whitespace-nowrap text-[#a5afbf]">
                성북구
              </div>
            </div>
          </div>
        </div>
        <div className="grid w-full grid-cols-3 gap-x-[2.581cqw] gap-y-[2.742cqw] pt-[3.387cqw]">
          {["중계동", "하계동", "공릉동", "공릉동", "공릉동", "공릉동"].map((district, i) => (
            <div key={i} className="flex flex-col gap-[0.806cqw]">
              <Image
                alt=""
                unoptimized={unoptimized}
                src={"/images/host-web/room" + (i + 1) + ".png"}
                width={176}
                height={143}
                className="h-[23.065cqw] w-full rounded-[1.613cqw] object-cover"
              />
              <div className="flex h-[5.161cqw] items-center justify-center rounded-[1.29cqw] bg-[#f6f9fc] text-[length:2.419cqw] leading-[3.548cqw] font-bold tracking-[-0.0363cqw] whitespace-nowrap text-[#2e3b49]">
                노원구 {district}의 아파트
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
function Upload({ unoptimized }: PreviewImageProps) {
  return (
    <div className="relative flex h-[87.742cqw] w-[100cqw] flex-col items-center rounded-[3.548cqw] border border-[#e6ebf3] bg-white shadow-[0cqw_0.323cqw_0.806cqw_#13294e0a,0cqw_3.226cqw_5cqw_#13294e21]">
      <Menu />
      <div className="relative flex h-[77.419cqw] w-[100cqw] shrink-0 flex-col items-start">
        <div className="absolute top-[3.548cqw] left-[5.806cqw] flex h-[18.71cqw] w-[88.387cqw] flex-col items-start">
          <div className="relative shrink-0 text-[length:2.581cqw] leading-[4.194cqw] font-medium tracking-[-0.023cqw] whitespace-nowrap text-[#626c7c]">
            사진 업로드
          </div>
          <div className="relative shrink-0 text-[length:4.516cqw] leading-[6.29cqw] font-bold tracking-[-0.117cqw] whitespace-nowrap text-[#151d25]">
            사용할 공간의 사진과 영상을 업로드해주세요
          </div>
          <div className="relative flex h-[5.161cqw] w-[88.387cqw] shrink-0 flex-col items-start justify-end">
            <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.871cqw] font-medium tracking-[-0.036cqw] whitespace-nowrap text-[#485361]">
              방의 분위기가 잘 보이는 사진일수록 입주자가 더 안심하고 선택할 수 있어요.
            </div>
          </div>
        </div>
        <div className="absolute top-[51.613cqw] left-[5.806cqw] flex h-[11.935cqw] w-[88.387cqw] flex-col items-start justify-center gap-[0.806cqw] rounded-[1.935cqw] bg-[#f6f9fc] px-[2.903cqw]">
          <div className="relative flex h-[3.548cqw] shrink-0 items-center gap-[0.968cqw]">
            <div className="relative size-[2.742cqw] shrink-0">
              <Image
                alt=""
                src="/images/host-web/info.svg"
                fill
                unoptimized
                className="object-fill"
              />
            </div>
            <div className="relative shrink-0 text-[length:2.581cqw] leading-[3.548cqw] font-bold tracking-[-0.044cqw] whitespace-nowrap text-[#2e3b49]">
              안내
            </div>
          </div>
          <div className="relative shrink-0 text-[length:2.419cqw] leading-[3.71cqw] font-medium tracking-[-0.027cqw] whitespace-nowrap text-[#485361]">
            방 전체가 잘 보이는 사진을 먼저 올려주세요. 첫 번째 사진은 대표사진으로 보여요.
          </div>
        </div>
        <div className="absolute top-[66.129cqw] left-[5.806cqw] flex h-[7.742cqw] w-[88.387cqw] items-center justify-end gap-[1.935cqw]">
          <div className="relative flex h-[7.419cqw] w-[18.065cqw] shrink-0 items-center justify-center rounded-[1.935cqw] border border-[#227dff] bg-white">
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-[#227dff]">
              이전으로
            </div>
          </div>
          <div className="relative flex h-[7.419cqw] w-[28.065cqw] shrink-0 items-center justify-center rounded-[1.935cqw] bg-[#227dff]">
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-bold tracking-[-0.027cqw] whitespace-nowrap text-white">
              다음으로
            </div>
          </div>
        </div>
        <div className="absolute top-[20cqw] left-[-3.871cqw] flex h-[29.355cqw] w-[107.742cqw] items-center justify-center gap-[1.935cqw] rounded-[3.548cqw] border border-[#e6ebf3] bg-white shadow-[0cqw_0.161cqw_0.565cqw_#13294e0d,0cqw_1.935cqw_2.903cqw_#13294e24]">
          <div className="relative flex size-[24.194cqw] shrink-0 flex-col items-center justify-center overflow-clip rounded-[2.097cqw]">
            <div className="relative size-[24.194cqw] shrink-0 rounded-[2.097cqw]">
              <Image
                alt=""
                unoptimized={unoptimized}
                src="/images/host-web/bedroom.png"
                width={300}
                height={300}
                className="absolute inset-0 size-full max-w-none rounded-[2.097cqw] object-cover"
              />
            </div>
            <div className="absolute top-[17.419cqw] left-0 flex h-[5.161cqw] w-[24.194cqw] items-center justify-center bg-[#227dff]">
              <div className="relative shrink-0 text-[length:2.742cqw] leading-[3.871cqw] font-bold tracking-[-0.008cqw] whitespace-nowrap text-white">
                대표 사진
              </div>
            </div>
          </div>
          <div className="relative flex size-[24.194cqw] shrink-0 flex-col items-center justify-center overflow-clip rounded-[2.097cqw]">
            <div className="relative size-[24.194cqw] shrink-0 rounded-[2.097cqw]">
              <Image
                alt=""
                unoptimized={unoptimized}
                src="/images/host-web/living.png"
                width={300}
                height={300}
                className="absolute inset-0 size-full max-w-none rounded-[2.097cqw] object-cover"
              />
            </div>
            <div className="absolute top-[1.29cqw] left-[18.871cqw] size-[4.032cqw]">
              <div className="absolute inset-[-1.29%_-5.29%_-9.29%_-5.29%]">
                <Image
                  alt=""
                  src="/images/host-web/cross.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
          <div className="relative flex size-[24.194cqw] shrink-0 flex-col items-center justify-center overflow-clip rounded-[2.097cqw]">
            <div className="relative size-[24.194cqw] shrink-0 rounded-[2.097cqw]">
              <Image
                alt=""
                unoptimized={unoptimized}
                src="/images/host-web/kitchen.png"
                width={300}
                height={300}
                className="absolute inset-0 size-full max-w-none rounded-[2.097cqw] object-cover"
              />
            </div>
            <div className="absolute top-[1.29cqw] left-[18.871cqw] size-[4.032cqw]">
              <div className="absolute inset-[-1.29%_-5.29%_-9.29%_-5.29%]">
                <Image
                  alt=""
                  src="/images/host-web/cross.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
          <div className="relative flex size-[24.194cqw] shrink-0 flex-col items-center justify-center gap-[1.613cqw] rounded-[2.097cqw] border-[0.194cqw] border-dashed border-[#a5afbf] bg-[#fafbfc]">
            <div className="relative flex size-[5.161cqw] shrink-0 items-center justify-center">
              <div className="relative flex shrink-0 items-center justify-center overflow-clip p-[0.645cqw]">
                <div className="relative size-[3.871cqw] shrink-0">
                  <div className="absolute inset-[-5.83%]">
                    <Image
                      alt=""
                      src="/images/host-web/add.svg"
                      fill
                      unoptimized
                      className="object-fill"
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="relative shrink-0 text-[length:2.742cqw] leading-[4.032cqw] font-semibold tracking-[-0.008cqw] whitespace-nowrap text-[#626c7c]">
              사진 추가
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
