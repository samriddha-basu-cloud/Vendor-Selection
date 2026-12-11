import { one } from "./db";

export async function vendorRfqAccess(vendorId: number, rfqId: number) {
  const [vendor, rfq, invite] = await Promise.all([
    one("SELECT id, org_id, status, categories, company_name FROM vendors WHERE id=$1", [vendorId]),
    one("SELECT * FROM rfqs WHERE id=$1", [rfqId]),
    one("SELECT * FROM rfq_vendors WHERE rfq_id=$1 AND vendor_id=$2", [rfqId, vendorId]),
  ]);
  if (!vendor || !rfq || rfq.status === "draft" || rfq.org_id !== vendor.org_id) return { ok: false as const };
  const inCategory = (vendor.categories || []).map(Number).includes(Number(rfq.category_id));
  const openToMe = rfq.visibility === "open" && vendor.status === "approved" && inCategory;
  if (!invite && !openToMe) return { ok: false as const };
  const now = Date.now();
  const beforeDue = rfq.status === "published" && (!rfq.bid_due_date || new Date(rfq.bid_due_date).getTime() > now);
  const revisionOpen = !!invite?.revision_until && new Date(invite.revision_until).getTime() > now && ["published", "evaluation"].includes(rfq.status);
  let reason = "";
  if (vendor.status !== "approved") reason = "Your company registration is awaiting approval by the purchaser.";
  else if (!beforeDue && !revisionOpen)
    reason = rfq.status === "published" ? "The bid due date has passed." : ({ evaluation: "Bidding has closed and the RFQ is under evaluation.", awarded: "This RFQ has been awarded.", closed: "This RFQ is closed.", cancelled: "This RFQ was cancelled by the purchaser." } as Record<string, string>)[rfq.status] || "Bidding is closed.";
  return { ok: true as const, vendor, rfq, invite, canSubmit: vendor.status === "approved" && (beforeDue || revisionOpen), reason, revisionOpen };
}
