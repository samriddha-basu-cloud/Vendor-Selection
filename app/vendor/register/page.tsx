import Link from "next/link";
import { q, one, getSetting } from "@/lib/db";
import AuthLayout from "@/components/AuthLayout";
import RegisterForm from "./RegisterForm";

export const dynamic = "force-dynamic";

export default async function Register({ searchParams }: { searchParams: Promise<{ org?: string }> }) {
  const slug = (await searchParams).org || "";
  const org = slug ? await one("SELECT id, name, slug, is_demo FROM organizations WHERE slug=$1", [slug]) : null;
  if (!org || org.is_demo) {
    return (
      <AuthLayout tone="vendor" title="Register as a supplier" subtitle="Suppliers register with a specific buying organization. Use the registration link the purchaser shared with you, or enter their organization code." footer={<>Already registered? <Link href="/vendor" className="font-medium text-white underline">Sign in</Link></>}>
        <form className="space-y-3">
          <label className="block">
            <span className="label">Organization code</span>
            <input name="org" className="input" defaultValue={slug} placeholder="e.g. abc-petrochemicals" required />
          </label>
          {slug && <p className="text-sm text-rose-600">{org?.is_demo ? "Case-study organizations do not accept registrations." : "No organization found with this code."}</p>}
          <button className="btn-primary w-full">Continue</button>
        </form>
      </AuthLayout>
    );
  }
  const cats = await q("SELECT id, name FROM equipment_categories WHERE org_id=$1 ORDER BY name", [org.id]);
  const certs = await getSetting<string[]>(org.id, "certifications", []);
  return (
    <AuthLayout tone="vendor" title={`Register with ${org.name}`} subtitle="After registration the purchaser reviews and approves your company. You can complete your full profile afterwards." footer={<>Already registered? <Link href="/vendor" className="font-medium text-white underline">Sign in</Link></>}>
      <RegisterForm categories={cats} certifications={certs} org={org.slug} />
    </AuthLayout>
  );
}
