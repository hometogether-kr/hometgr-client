import Link from "next/link";

import { ROUTES } from "@/shared/config";

const linkClass =
  "inline-flex min-h-11 items-center rounded-sm text-sm underline underline-offset-4 hover:text-grayscale-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500";

export function FooterPolicyLinks() {
  return (
    <nav aria-label="약관 및 정책" className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
      <Link href={ROUTES.terms} className={linkClass}>
        이용약관
      </Link>
      <Link href={ROUTES.privacyPolicy} className={`${linkClass} font-semibold`}>
        개인정보 처리방침
      </Link>
    </nav>
  );
}
