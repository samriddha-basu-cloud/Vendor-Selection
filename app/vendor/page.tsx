import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import AuthForm from "@/components/AuthForm";
import { getVendorSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function VendorLogin() {
  if (await getVendorSession()) redirect("/vendor/dashboard");
  return (
    <AuthLayout tone="vendor" title="Vendor portal" subtitle="Sign in to view RFQs, submit quotations and track your purchase orders." footer={<>New supplier? <Link href="/vendor/register" className="font-medium text-white underline">Register your company</Link></>}>
      <AuthForm endpoint="/api/vendor-auth/login" redirectTo="/vendor/dashboard" submitLabel="Sign in" fields={[{ name: "email", label: "Email", type: "email" }, { name: "password", label: "Password", type: "password" }]} />
    </AuthLayout>
  );
}
