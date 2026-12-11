import { q } from "./db";

/** RFQs visible to a vendor: invited, or open RFQs in the vendor's categories */
export function vendorRfqs(vendorId: number) {
  return q(
    `SELECT r.id, r.rfq_number, r.title, r.category_name, r.type_name, r.status, r.bid_due_date, r.currency, r.quantity, r.unit, r.visibility,
       rv.status AS invite_status, rv.revision_until, qt.id AS quotation_id, qt.status AS quote_status, qt.total_amount, qt.revision
     FROM rfqs r
     JOIN vendors v ON v.id=$1
     LEFT JOIN rfq_vendors rv ON rv.rfq_id=r.id AND rv.vendor_id=v.id
     LEFT JOIN quotations qt ON qt.rfq_id=r.id AND qt.vendor_id=v.id
     WHERE r.status NOT IN ('draft') AND r.org_id = v.org_id
       AND (rv.vendor_id IS NOT NULL OR (r.visibility='open' AND v.status='approved' AND r.status='published' AND v.categories @> to_jsonb(r.category_id)))
     ORDER BY CASE WHEN r.status='published' THEN 0 ELSE 1 END, r.bid_due_date NULLS LAST`,
    [vendorId]
  );
}
