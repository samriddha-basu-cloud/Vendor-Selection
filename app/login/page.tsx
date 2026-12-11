import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import AuthForm from "@/components/AuthForm";
import { one } from "@/lib/db";
import { getOrgSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getOrgSession()) redirect("/dashboard");
  const u = await one<{ n: number }>("SELECT COUNT(*)::int AS n FROM users");
  if (!u || u.n === 0) redirect("/setup");
  return (
    <AuthLayout
      title="Sign in to the procurement portal"
      subtitle="For buyers, engineers, evaluators and approvers."
      footer={<>Are you a supplier? <Link className="font-medium text-white underline" href="/vendor">Go to the vendor portal</Link></>}
    >
      <AuthForm
        endpoint="/api/auth/login"
        redirectTo="/dashboard"
        submitLabel="Sign in"
        fields={[
          { name: "email", label: "Email", type: "email" },
          { name: "password", label: "Password", type: "password" },
        ]}
      />
    </AuthLayout>
  );
}
