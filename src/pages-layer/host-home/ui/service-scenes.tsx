import Image from "next/image";
export function StudentCheck() {
  return (
    <div className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px] bg-[#edeff4]">
      <div
        className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px]"
        style={{
          backgroundImage:
            "linear-gradient(132.7093903665182deg, rgb(245, 247, 250) 0%, rgb(233, 239, 248) 100%)",
        }}
      >
        <div className="absolute top-[25.5px] left-[36.5px] flex h-[178px] w-[177px] flex-col items-center gap-[8px] rounded-[16px] bg-white pt-[16px] shadow-[0px_1px_1.5px_#14294f0a,0px_4px_5.5px_#14294f1a]">
          <div className="relative flex size-[86px] shrink-0 flex-col items-center justify-center rounded-[16px] border-[2.5px] border-[#227dff] bg-white">
            <div className="absolute top-[-2.5px] left-[20.5px] h-[86px] w-[40px] bg-white" />
            <div className="absolute top-[20.5px] left-[-2.5px] h-[40px] w-[86px] bg-white" />
            <div className="absolute top-[4px] left-[4px] size-[73px] rounded-[10.5px]">
              <div className="absolute inset-0 overflow-hidden rounded-[10.5px]">
                <Image
                  alt=""
                  unoptimized
                  src="/images/host-web/student.png"
                  width={640}
                  height={640}
                  className="absolute top-[-2.28%] left-[-138.83%] size-[253.81%] max-w-none"
                />
              </div>
            </div>
          </div>
          <div className="relative flex h-[37.5px] w-[157px] shrink-0 flex-col items-center justify-center gap-[1.5px]">
            <div className="relative flex h-[20.5px] w-[157px] shrink-0 items-center justify-center gap-[3px]">
              <div className="relative shrink-0 text-[14px] leading-[1.3] font-bold tracking-[-0.14px] whitespace-nowrap text-[#151d25]">
                이○준 학생
              </div>
              <div className="relative size-[14.5px] shrink-0">
                <Image
                  alt=""
                  src="/images/host-web/verified.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
            <div className="relative shrink-0 text-[10px] leading-[1.4] font-medium tracking-[-0.1px] whitespace-nowrap text-[#485361]">
              컴퓨터공학과 · 2학년
            </div>
          </div>
        </div>
        <div className="absolute top-[181.5px] left-[28px] flex h-[41px] w-[194px] items-center justify-center gap-[5.52px] rounded-[11.04px] bg-[#1c6be3] px-[12.88px] shadow-[0px_1.5px_4px_0px_#14294f0f,0px_6px_13px_0px_#0d52e533]">
          <div className="relative flex size-[18.4px] shrink-0 items-center justify-center">
            <div className="relative size-[18.4px] shrink-0">
              <Image
                alt=""
                src="/images/host-web/checked.svg"
                fill
                unoptimized
                className="object-fill"
              />
            </div>
          </div>
          <div className="relative shrink-0 text-[13.8px] leading-[1.5] font-bold whitespace-nowrap text-white">
            학생 신원 확인 완료
          </div>
        </div>
      </div>
    </div>
  );
}
export function HouseRules() {
  return (
    <div className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px] bg-[#edeff4]">
      <div className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px]">
        <div aria-hidden className="absolute inset-0 rounded-[32px]">
          <div className="absolute inset-0 overflow-hidden rounded-[32px]">
            <Image
              alt=""
              unoptimized
              src="/images/host-web/student.png"
              width={640}
              height={640}
              className="absolute top-[-103.9%] left-[-1.23%] size-[205.34%] max-w-none"
            />
          </div>
          <div className="absolute inset-0 rounded-[32px] bg-[#edf0f54d]" />
        </div>
        <div className="absolute top-[29px] left-[36px] flex h-[256px] w-[178px] flex-col items-center rounded-[15px] bg-white px-[13px] shadow-[0px_1px_1.5px_#14294f0a,0px_4px_5.5px_#14294f1a]">
          <div className="relative flex h-[50px] w-[152px] shrink-0 items-center">
            <div className="relative shrink-0 text-[14px] leading-[1.3] font-bold tracking-[-0.14px] whitespace-nowrap text-[#151d25]">
              우리 집 생활 규칙
            </div>
          </div>
          <div className="relative h-[0.75px] w-[152px] shrink-0 bg-[#e6ebf3]" />
          <div className="relative flex h-[37px] w-[152px] shrink-0 items-center justify-between">
            <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-[#2e3b49]">
              주방 사용 금지
            </div>
            <div className="relative h-[20px] w-[35px] shrink-0">
              <div className="absolute inset-[0_-1.43%_-7.5%_0]">
                <Image
                  alt=""
                  src="/images/host-web/on.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
          <div className="relative flex h-[37px] w-[152px] shrink-0 items-center justify-between">
            <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-[#2e3b49]">
              식사는 따로 하기
            </div>
            <div className="relative h-[20px] w-[35px] shrink-0">
              <div className="absolute inset-[0_0_-7.5%_-1.43%]">
                <Image
                  alt=""
                  src="/images/host-web/off.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
          <div className="relative h-[51px] w-[152px] shrink-0" />
          <div className="relative flex h-[37px] w-[152px] shrink-0 items-center justify-between">
            <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-[#2e3b49]">
              방문객 사전 동의
            </div>
            <div className="relative h-[20px] w-[35px] shrink-0">
              <div className="absolute inset-[0_-1.43%_-7.5%_0]">
                <Image
                  alt=""
                  src="/images/host-web/on.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
          <div className="relative flex h-[37px] w-[152px] shrink-0 items-center justify-between">
            <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-[#2e3b49]">
              주방 사용 후 정리
            </div>
            <div className="relative h-[20px] w-[35px] shrink-0">
              <div className="absolute inset-[0_-1.43%_-7.5%_0]">
                <Image
                  alt=""
                  src="/images/host-web/on.svg"
                  fill
                  unoptimized
                  className="object-fill"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="absolute top-[154px] left-[16px] flex h-[48px] w-[218px] items-center justify-between rounded-[12px] border border-[#c2dbff] bg-white px-[14px] shadow-[0px_2px_5px_0px_#14294f0f,0px_8px_16px_0px_#0d52e52b]">
          <div className="relative shrink-0 text-[12px] leading-[1.4] font-bold tracking-[-0.12px] whitespace-nowrap text-[#151d25]">
            밤 10시 이후 정숙
          </div>
          <div className="relative h-[25px] w-[43.75px] shrink-0">
            <div className="absolute inset-[0_-1.43%_-7.5%_0]">
              <Image
                alt=""
                src="/images/host-web/quiet.svg"
                fill
                unoptimized
                className="object-fill"
              />
            </div>
          </div>
        </div>
        <div className="absolute top-[181.5px] left-[198.5px] h-[26.04px] w-[22.68px] overflow-clip shadow-[0px_2px_2px_#14294f33]">
          <div className="absolute inset-[5.33%_6.05%_5%_5.56%]">
            <div className="absolute inset-[-5.4%_-6.28%]">
              <Image
                alt=""
                src="/images/host-web/pointer.svg"
                fill
                unoptimized
                className="object-fill"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
export function Mediation() {
  return (
    <div className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px] bg-[#edeff4]">
      <div
        className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px]"
        style={{
          backgroundImage:
            "linear-gradient(132.7093903665182deg, rgb(245, 246, 249) 0%, rgb(236, 240, 246) 100%)",
        }}
      >
        <div className="absolute top-[21.5px] left-[21.5px] size-[207px]">
          <Image alt="" src="/images/host-web/orbit.svg" fill unoptimized className="object-fill" />
        </div>
        <div className="absolute top-[51px] left-[51px] size-[148px]">
          <Image
            alt=""
            unoptimized
            src="/images/host-web/manager.png"
            width={300}
            height={300}
            className="absolute inset-0 block size-full max-w-none"
          />
        </div>
        <div className="absolute top-[57.5px] left-[57.5px] size-[135px]">
          <Image
            alt=""
            src="/images/host-web/inner-ring.svg"
            fill
            unoptimized
            className="object-fill"
          />
        </div>
        <div className="absolute top-[151.75px] left-[23.25px] size-[6.5px]">
          <Image alt="" src="/images/host-web/dot.svg" fill unoptimized className="object-fill" />
        </div>
        <div className="absolute top-[79.25px] left-[216.25px] size-[6.5px]">
          <Image alt="" src="/images/host-web/dot.svg" fill unoptimized className="object-fill" />
        </div>
        <div className="absolute top-[80.75px] left-[182.75px] size-[6.5px]">
          <Image alt="" src="/images/host-web/dot.svg" fill unoptimized className="object-fill" />
        </div>
        <div className="absolute top-[163.75px] left-[61.75px] size-[6.5px]">
          <Image alt="" src="/images/host-web/dot.svg" fill unoptimized className="object-fill" />
        </div>
        <div className="absolute top-[24px] left-[26.5px] size-[48px]">
          <div className="absolute inset-[-10.42%_-18.75%_-27.08%_-18.75%]">
            <Image
              alt=""
              unoptimized
              src="/images/host-web/owner.png"
              width={300}
              height={300}
              className="block size-full max-w-none"
            />
          </div>
        </div>
        <div className="absolute top-[178px] left-[175.5px] size-[48px]">
          <div className="absolute inset-[-10.42%_-18.75%_-27.08%_-18.75%]">
            <Image
              alt=""
              unoptimized
              src="/images/host-web/guest.png"
              width={300}
              height={300}
              className="block size-full max-w-none"
            />
          </div>
        </div>
        <div className="absolute top-[30px] left-[80.5px] flex h-[34px] w-[139px] items-center justify-center rounded-tl-[13px] rounded-tr-[13px] rounded-br-[13px] rounded-bl-[2.5px] bg-white shadow-[0px_1px_1.5px_#14294f0a,0px_4px_5.5px_#14294f1a]">
          <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-[#2e3b49]">
            밤에 세탁기 소리가 커요.
          </div>
        </div>
        <div className="absolute top-[185px] left-[33.5px] flex h-[34px] w-[136px] items-center justify-center rounded-tl-[13px] rounded-tr-[13px] rounded-br-[2.5px] rounded-bl-[13px] bg-[#227dff] shadow-[0px_5px_4.5px_#0d52e52b]">
          <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-white">
            저녁 9시 전에 마칠게요.
          </div>
        </div>
        <div className="absolute top-[91px] left-[46px] flex h-[68px] w-[158px] flex-col items-center justify-center gap-[6px] rounded-[13px] bg-white shadow-[0px_1px_1.75px_#14294f0d,0px_7.5px_8px_#14294f24]">
          <div className="relative flex h-[22.5px] w-[135px] shrink-0 items-center justify-center gap-[5px]">
            <div className="relative size-[21.5px] shrink-0">
              <Image
                alt=""
                src="/images/host-web/manager-logo.svg"
                fill
                unoptimized
                className="object-fill"
              />
            </div>
            <div className="relative shrink-0 text-[11px] leading-[1.4] font-bold tracking-[-0.11px] whitespace-nowrap text-[#151d25]">
              홈투게더 매니저
            </div>
          </div>
          <div className="relative shrink-0 text-[10px] leading-[1.4] font-bold tracking-[-0.1px] whitespace-nowrap text-[#485361]">
            세탁 시간을 조율해 볼게요.
          </div>
        </div>
      </div>
    </div>
  );
}
export function Receipt() {
  return (
    <div className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px] bg-[#edeff4]">
      <div className="relative flex size-[250px] shrink-0 flex-col items-center justify-center overflow-clip rounded-[32px]">
        <div className="absolute inset-0 overflow-hidden rounded-[32px]">
          <Image
            alt=""
            unoptimized
            src="/images/host-web/student.png"
            width={640}
            height={640}
            className="absolute top-[-101.82%] left-[-101.82%] size-[202.43%] max-w-none"
          />
        </div>
        <div className="absolute top-[36px] left-[41.5px] flex h-[238px] w-[167px] flex-col items-center rounded-[13px] bg-white shadow-[0px_2px_2.25px_#14294f0d,0px_6px_8.5px_#14294f21]">
          <div className="relative flex h-[99px] w-[167px] shrink-0 flex-col items-center justify-center gap-px pt-[19px] font-bold whitespace-nowrap">
            <div className="relative shrink-0 text-[12px] leading-[1.4] tracking-[-0.12px] text-[#2e3b49]">
              집주인 이용료
            </div>
            <div className="relative shrink-0 text-[33px] leading-[39px] tracking-[-0.33px] text-[#1c6be3]">
              0원
            </div>
          </div>
          <div className="relative h-0 w-[154px] shrink-0">
            <div className="absolute inset-[-1px_0_0_0]">
              <Image
                alt=""
                src="/images/host-web/tear.svg"
                fill
                unoptimized
                className="object-fill"
              />
            </div>
          </div>
          <div className="relative flex h-[87px] w-[142px] shrink-0 flex-col items-center justify-center text-[10px] leading-[1.5] whitespace-nowrap">
            <div className="relative flex h-[26px] w-[135px] shrink-0 items-center justify-between bg-white px-[2.5px]">
              <div className="relative shrink-0 font-medium text-[#485361]">학생 소개</div>
              <div className="relative shrink-0 font-semibold text-[#2e3b49]">0원</div>
            </div>
            <div className="relative flex h-[26px] w-[135px] shrink-0 items-center justify-between bg-white px-[2.5px]">
              <div className="relative shrink-0 font-medium text-[#485361]">생활 상담</div>
              <div className="relative shrink-0 font-semibold text-[#2e3b49]">0원</div>
            </div>
            <div className="relative flex h-[26px] w-[135px] shrink-0 items-center justify-between bg-white px-[2.5px]">
              <div className="relative shrink-0 font-medium text-[#485361]">월세 관리</div>
              <div className="relative shrink-0 font-semibold text-[#2e3b49]">0원</div>
            </div>
          </div>
          <div className="relative h-[0.75px] w-[132px] shrink-0 bg-[#e6ebf3]" />
          <div className="relative flex h-[40px] w-[128px] shrink-0 items-start justify-between pt-[6px] text-[9px] leading-[1.4] font-bold tracking-[-0.09px] whitespace-nowrap">
            <div className="relative shrink-0 text-[#485361]">적용 기간</div>
            <div className="relative shrink-0 text-[#2e3b49]">2026년까지</div>
          </div>
        </div>
        <div className="absolute top-[127.5px] left-[34px] size-[15px]">
          <Image
            alt=""
            unoptimized
            src="/images/host-web/confetti-left.png"
            width={300}
            height={300}
            className="absolute inset-0 block size-full max-w-none"
          />
        </div>
        <div className="absolute top-[127.5px] left-[201px] size-[15px]">
          <Image
            alt=""
            unoptimized
            src="/images/host-web/confetti-right.png"
            width={300}
            height={300}
            className="absolute inset-0 block size-full max-w-none"
          />
        </div>
        <div className="absolute top-[14px] left-[101px] size-[48px]">
          <div className="absolute inset-[-4.17%_-14.58%_-25%_-14.58%]">
            <Image
              alt=""
              src="/images/host-web/badge-ring.svg"
              fill
              unoptimized
              className="object-fill"
            />
          </div>
        </div>
        <div className="absolute top-[13px] left-[100px] size-[50px]">
          <Image alt="" src="/images/host-web/badge.svg" fill unoptimized className="object-fill" />
        </div>
      </div>
    </div>
  );
}
