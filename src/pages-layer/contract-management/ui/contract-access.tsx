"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import type { ContractRole } from "@/domains/contract";
import { useSession } from "@/domains/user";
import { ROUTES } from "@/shared/config";

import { contractCardClass, ContractLayout, ContractNotice } from "./contract-layout";

interface ContractAccessProps {
  role: ContractRole;
  returnTo: string;
  section?: { title: string; href: string };
  children: (user: { id: string; name: string | null }) => ReactNode;
}

export function ContractAccess({ role, returnTo, section, children }: ContractAccessProps) {
  const { isLoading, isAuthenticated, session } = useSession();
  const listHref =
    section?.href ?? (role === "host" ? ROUTES.contracts.hostList : ROUTES.contracts.studentList);

  if (!isLoading && isAuthenticated && session.user?.role === role) {
    return children(session.user);
  }

  const loginSearch = new URLSearchParams({ mode: role === "host" ? "host" : "guest", returnTo });
  return (
    <ContractLayout
      title={section?.title ?? "계약서 관리"}
      listHref={listHref}
      sectionLabel={section?.title}
    >
      <div className={contractCardClass}>
        {isLoading ? (
          <ContractNotice>계약 정보를 불러오고 있어요.</ContractNotice>
        ) : !isAuthenticated || !session.user ? (
          <>
            <ContractNotice>계약을 확인하려면 로그인해 주세요.</ContractNotice>
            <Link
              href={`${ROUTES.auth.login}?${loginSearch}`}
              className="mt-3 inline-block font-semibold text-primary-600 underline"
            >
              로그인하기
            </Link>
          </>
        ) : (
          <>
            <ContractNotice>
              {role === "host" ? "집주인" : "게스트"} 모드에서 확인할 수 있어요.
            </ContractNotice>
            <Link
              href={ROUTES.myPage}
              className="mt-3 inline-block font-semibold text-primary-600 underline"
            >
              마이페이지로 돌아가기
            </Link>
          </>
        )}
      </div>
    </ContractLayout>
  );
}
