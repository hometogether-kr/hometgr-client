import { ContractFlow } from "@/features/online-lease";
import { leasePageAccess } from "@/features/online-lease/server";
export async function OnlineLeasePage({ flow }: { flow: string }) {
  return <ContractFlow access={await leasePageAccess(flow)} />;
}
