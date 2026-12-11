import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import VendorLoginForm from "@/components/VendorLoginForm";
import { getVendorSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function VendorLogin() {
  if (await getVendorSession()) redirect("/vendor/dashboard");
  return (
    <AuthLayout tone="vendor" title="Vendor portal" subtitle="Sign in to view RFQs, submit quotations and track your purchase orders." footer={<>New supplier? <Link href="/vendor/register" className="font-medium text-white underline">Register with a buyer</Link> · <Link href="/" className="underline">Home</Link></>}>
      <VendorLoginForm />
    </AuthLayout>
  );
}
