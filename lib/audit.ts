import { q } from "./db";
import type { OrgSession, VendorSession } from "./auth";

export async function audit(
  actor: OrgSession | VendorSession | null,
  action: string,
  entity: string,
  entityId: number | null,
  details: Record<string, unknown> = {},
  rfqId: number | null = null
) {
  try {
    await q(
      `INSERT INTO audit_logs (org_id, actor_type, actor_id, actor_name, action, entity, entity_id, rfq_id, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [actor?.orgId ?? null, actor?.kind ?? "system", actor?.id ?? null, actor?.name ?? "System", action, entity, entityId, rfqId, JSON.stringify(details)]
    );
  } catch (e) {
    console.error("audit failed", e);
  }
}
