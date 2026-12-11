import Link from "next/link";
import { q, getSetting } from "@/lib/db";
import AuthLayout from "@/components/AuthLayout";
import RegisterForm from "./RegisterForm";

export const dynamic = "force-dynamic";

export default async function Register() {
  const cats = await q("SELECT id, name FROM equipment_categories ORDER BY name");
  const certs = await getSetting<string[]>("certifications", []);
  return (
    <AuthLayout tone="vendor" title="Register as a supplier" subtitle="After registration the purchaser reviews and approves your company. You can complete your full profile afterwards." footer={<>Already registered? <Link href="/vendor" className="font-medium text-white underline">Sign in</Link></>}>
      <RegisterForm categories={cats} certifications={certs} />
    </AuthLayout>
  );
}
