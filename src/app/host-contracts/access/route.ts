import type { NextRequest } from "next/server";

import { receiveInvitation } from "@/features/online-lease/server";
export function GET(request: NextRequest) {
  return receiveInvitation(request, "access");
}
