import type { NextRequest } from "next/server";

import { handleLeaseRequest } from "@/features/online-lease/server";
interface Route {
  params: Promise<{ flow: string; operation: string }>;
}
async function handle(request: NextRequest, route: Route) {
  const { flow, operation } = await route.params;
  return handleLeaseRequest(request, flow, operation);
}
export { handle as GET, handle as PATCH, handle as POST };
