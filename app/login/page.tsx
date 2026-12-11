import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import AuthForm from "@/components/AuthForm";
import { getOrgSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getOrgSession()) redirect("/dashboard");
  return (
    <AuthLayout
      title="Sign in to the procurement portal"
      subtitle="For buyers, engineers, evaluators and approvers of your organization."
      footer={
        <span className="space-x-2">
          <Link className="font-medium text-white underline" href="/signup">Create a new organization</Link>
          <span className="text-slate-500">·</span>
          <Link className="underline" href="/vendor">Supplier portal</Link>
          <span className="text-slate-500">·</span>
          <Link className="underline" href="/case-studies/case1">See a live case study</Link>
        </span>
      }
    >
      <AuthForm endpoint="/api/auth/login" redirectTo="/dashboard" submitLabel="Sign in" fields={[{ name: "email", label: "Work email", type: "email" }, { name: "password", label: "Password", type: "password" }]} />
    </AuthLayout>
  );
}
