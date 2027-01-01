"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

import { useAccountMode, useSession } from "@/domains/user";
import { AccountModeSwitch } from "@/features/switch-account-mode";
import { GUEST_MENU, HOST_MENU, ROUTES } from "@/shared/config";
import { cn } from "@/shared/lib/cn";
import { BtnCta } from "@/shared/ui/btn-cta";
import { BtnText } from "@/shared/ui/btn-text";
import { Icon } from "@/shared/ui/icons";

/** 아이콘과 워드마크가 합쳐진 155×28 로고 */
const LOGO = "/images/logos/logo-m.svg";
const IC_ARROW_DOWN = "/icons/ic_nav_arrow.svg";

interface SubMenuItem {
  label: string;
  href: string;
}

const MENU = {
  intro: { label: "서비스 소개", href: ROUTES.intro.root },
  listing: HOST_MENU,
  finding: GUEST_MENU,
  support: { label: "고객센터", href: ROUTES.support },
} as const;

type MenuKey = "intro" | "listing" | "finding" | "support";

/**
 * 현재 경로가 속한 메뉴
 *
 * 활성 메뉴를 페이지가 내려주면 새 화면을 추가할 때마다 빠뜨리기 쉬워, 경로에서
 * 직접 판단합니다. 하위 화면(예: 매물 등록 3단계)도 상위 메뉴가 활성화됩니다.
 */
function toActiveMenu(pathname: string): MenuKey | null {
  const startsWith = (prefix: string) => pathname === prefix || pathname.startsWith(`${prefix}/`);

  if (pathname === ROUTES.home || startsWith("/intro")) {
    return "intro";
  }
  if (startsWith("/listing") || MENU.listing.items.some(({ href }) => startsWith(href)))
    return "listing";
  if (startsWith(ROUTES.rooms) || MENU.finding.items.some(({ href }) => startsWith(href)))
    return "finding";
  if (startsWith(ROUTES.support)) return "support";

  return null;
}

function ArrowIcon({ open }: { open: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-4.5 w-[13.4px] flex-col items-center justify-center transition-transform",
        open ? "rotate-180" : "",
      )}
      aria-hidden="true"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- next/image는 dangerouslyAllowSVG 없이 SVG를 막습니다 */}
      <img alt="" src={IC_ARROW_DOWN} className="block max-w-none" />
    </span>
  );
}

function SubMenu({ items, onClose }: { items: readonly SubMenuItem[]; onClose: () => void }) {
  return (
    <div className="absolute top-[calc(100%+16px)] left-0 z-20 flex w-max flex-col">
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onClose}
          className="p-2.5 text-sm leading-5 font-medium text-grayscale-700 hover:font-semibold hover:text-grayscale-800"
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}

/**
 * GNB 내비게이션 (Figma: navigation, node 155:2328)
 *
 * - closed: h-52 흰 배경 바
 * - opened: 하위 메뉴 행 수에 맞춰 하단 패널을 펼칩니다.
 * - state=default(1504:40401): 로그인/회원가입(BtnCta stroke xs)
 * - state=login(1504:40490): 구분선 + 프로필 → 마이페이지
 *
 * 로그인 여부는 페이지가 내려주는 값이 아니라 실제 세션에서 읽습니다. 헤더는 모든
 * 화면에 공통으로 붙어서, 화면마다 상태를 전달하면 어긋나기 쉽습니다.
 */
export function Navigation() {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, account } = useSession();
  const { mode, homeHref, isModeReady } = useAccountMode();
  const [openMenu, setOpenMenu] = useState<"listing" | "finding" | null>(null);
  const menuKey = mode === "host" ? "listing" : "finding";
  const menu = MENU[menuKey];
  const open = isModeReady && openMenu === menuKey;
  const activeItem = toActiveMenu(pathname);

  return (
    <header className="relative w-full bg-white" onMouseLeave={() => setOpenMenu(null)}>
      <div className="flex h-[52px] items-center justify-center border-b border-grayscale-100">
        <div className="site-container flex min-w-0 items-center justify-between py-1">
          <div className="flex items-center gap-4 xl:gap-12">
            <Link href={homeHref} className="flex items-center py-2" aria-label="Home Together">
              {/* eslint-disable-next-line @next/next/no-img-element -- next/image는 dangerouslyAllowSVG 없이 SVG를 막습니다 */}
              <img src={LOGO} alt="Home Together" width={155} height={28} className="block" />
            </Link>
            <nav className="flex items-center gap-2 xl:gap-8">
              <div className="p-2.5">
                <Link
                  href={homeHref}
                  className={cn(
                    "text-sm leading-5",
                    activeItem === "intro"
                      ? "font-bold text-primary-500"
                      : "font-medium text-grayscale-700 hover:font-semibold hover:text-grayscale-800",
                  )}
                >
                  {MENU.intro.label}
                </Link>
              </div>
              {isModeReady && (
                <div
                  className="relative p-2.5"
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse") setOpenMenu(menuKey);
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) setOpenMenu(null);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape" && open) {
                      setOpenMenu(null);
                      event.currentTarget.querySelector("button")?.focus();
                    }
                  }}
                >
                  <BtnText
                    size="14"
                    selected={activeItem === menuKey}
                    rightIcon={<ArrowIcon open={open} />}
                    aria-expanded={open}
                    onClick={(event) => {
                      const mouse =
                        event.nativeEvent instanceof PointerEvent &&
                        event.nativeEvent.pointerType === "mouse";
                      setOpenMenu(open && !mouse ? null : menuKey);
                    }}
                  >
                    {menu.label}
                  </BtnText>
                  {open && <SubMenu items={menu.items} onClose={() => setOpenMenu(null)} />}
                </div>
              )}
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <div className="p-2.5">
              <Link
                href={MENU.support.href}
                className={cn(
                  "text-sm leading-5",
                  activeItem === "support"
                    ? "font-bold text-primary-500"
                    : "font-medium text-grayscale-700 hover:font-semibold hover:text-grayscale-800",
                )}
              >
                {MENU.support.label}
              </Link>
            </div>
            {/*
              `isAuthenticated`는 조회 전에는 서버가 내려준 쿠키 힌트를 쓰므로 첫 HTML부터
              맞는 쪽이 그려집니다. 높이를 고정해 조회 결과로 바뀔 때 세로 정렬이
              흔들리지 않게 합니다.
            */}
            <div className="flex h-8 items-center gap-4">
              <AccountModeSwitch />
              {isAuthenticated ? (
                <>
                  <span className="h-4 w-px bg-grayscale-200" aria-hidden="true" />
                  <Link
                    href={ROUTES.myPage}
                    className="flex items-center px-3 py-1.5"
                    aria-label={account?.name ? `${account.name}님 마이페이지` : "마이페이지"}
                  >
                    <span className="flex size-8 items-center justify-center overflow-hidden rounded-full bg-grayscale-100 text-grayscale-400">
                      <Icon name="account_circle" size={32} filled />
                    </span>
                  </Link>
                </>
              ) : (
                <BtnCta variant="stroke" size="xs" onClick={() => router.push(ROUTES.auth.login)}>
                  로그인/회원가입
                </BtnCta>
              )}
            </div>
          </div>
        </div>
      </div>
      {open && (
        <div
          className="absolute top-full left-0 z-10 w-full border-b border-grayscale-100 bg-white"
          style={{ height: 34 + menu.items.length * 40 }}
          aria-hidden="true"
        />
      )}
    </header>
  );
}
