import { one } from "./db";
import { ApiError } from "./api";

export async function ownRfq(orgId: number, id: number) {
  const rfq = await one("SELECT * FROM rfqs WHERE id=$1 AND org_id=$2", [id, orgId]);
  if (!rfq) throw new ApiError(404, "RFQ not found");
  return rfq;
}
