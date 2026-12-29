import { promotions } from "@/modules/wallet/read";

export async function GET() {
  return Response.json(await promotions());
}
