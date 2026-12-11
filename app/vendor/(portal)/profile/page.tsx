import { requireVendorPage } from "@/lib/auth";
import { one, q, getSetting } from "@/lib/db";
import { PageHeader, Card, StatusBadge } from "@/components/ui";
import ProfileForm from "./ProfileForm";
import ChangePassword from "@/app/(org)/settings/ChangePassword";

export default async function VendorProfile() {
  const s = await requireVendorPage();
  const v = await one("SELECT * FROM vendors WHERE id=$1", [s.id]);
  const cats = await q("SELECT id, name FROM equipment_categories WHERE org_id=$1 ORDER BY name", [s.orgId]);
  const certs = await getSetting<string[]>(s.orgId, "certifications", []);
  const { password_hash, org_notes, ...vendor } = v!;
  return (
    <>
      <PageHeader title="Company profile" subtitle={<span className="flex items-center gap-2">Registration status <StatusBadge status={v!.status} /></span>} />
      <ProfileForm vendor={vendor} categories={cats} certifications={certs} />
      <Card title="Change password" className="mt-4 max-w-lg"><ChangePassword endpoint="/api/vendor/password" /></Card>
    </>
  );
}
