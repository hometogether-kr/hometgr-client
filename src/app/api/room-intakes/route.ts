import { receiveRoomIntake } from "@/features/register-room/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  return receiveRoomIntake(request);
}
