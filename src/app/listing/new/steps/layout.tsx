import { type ReactNode, Suspense } from "react";

import { ListingDraftFlow, ListingDraftState } from "@/widgets/listing-step-layout";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ListingDraftState status="loading" />}>
      <ListingDraftFlow>{children}</ListingDraftFlow>
    </Suspense>
  );
}
