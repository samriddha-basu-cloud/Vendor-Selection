import { redirect } from "next/navigation";
import AuthLayout from "@/components/AuthLayout";
import AuthForm from "@/components/AuthForm";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const u = await one<{ n: number }>("SELECT COUNT(*)::int AS n FROM users");
  if (u && u.n > 0) redirect("/login");
  return (
    <AuthLayout title="First-time setup" subtitle="Create the administrator account for your organization. This page is only available while no users exist.">
      <AuthForm
        endpoint="/api/auth/setup"
        redirectTo="/dashboard"
        submitLabel="Create administrator"
        fields={[
          { name: "orgName", label: "Organization name", placeholder: "e.g. ABC Petrochemicals Ltd." },
          { name: "name", label: "Your name" },
          { name: "email", label: "Email", type: "email" },
          { name: "password", label: "Password (min 8 characters)", type: "password" },
        ]}
      />
    </AuthLayout>
  );
}
