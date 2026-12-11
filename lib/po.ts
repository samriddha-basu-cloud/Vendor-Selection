import { q, one } from "./db";
import { ApiError } from "./api";
import { PO_STAGES } from "./format";

export async function addPoEvent(poId: number, b: any, actor: { type: "org" | "vendor"; name: string; orgId: number; vendorId?: number }) {
  const po = await one("SELECT * FROM purchase_orders WHERE id=$1 AND org_id=$2", [poId, actor.orgId]);
  if (!po || (actor.vendorId && po.vendor_id !== actor.vendorId)) throw new ApiError(404, "Purchase order not found");
  const stage = b.status ? PO_STAGES.find((s) => s.key === b.status) : null;
  if (b.status && !stage) throw new ApiError(400, "Unknown stage");
  if (actor.type === "vendor" && b.status && ["commissioned", "closed"].includes(b.status)) throw new ApiError(403, "Only the purchaser can mark commissioning or closure");
  const progress = b.progress !== undefined && b.progress !== null && b.progress !== "" ? Math.max(0, Math.min(100, Number(b.progress))) : stage?.progress ?? po.progress;
  if (!b.status && !b.note) throw new ApiError(400, "Add a note or choose a stage");
  await q("INSERT INTO po_events (po_id, status, progress, note, actor_type, actor_name) VALUES ($1,$2,$3,$4,$5,$6)", [poId, b.status || null, progress, b.note || null, actor.type, actor.name]);
  const deliveredOn = b.status === "delivered" ? b.delivered_on || new Date().toISOString().slice(0, 10) : null;
  await q(
    `UPDATE purchase_orders SET status=COALESCE($2,status), progress=$3, delivered_on=COALESCE($4::date, delivered_on),
     expected_delivery=COALESCE($5::date, expected_delivery), updated_at=NOW() WHERE id=$1`,
    [poId, b.status || null, progress, deliveredOn, actor.type === "org" ? b.expected_delivery || null : null]
  );
  return po;
}
