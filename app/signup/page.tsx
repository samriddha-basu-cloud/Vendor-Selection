import Link from "next/link";
import AuthLayout from "@/components/AuthLayout";
import SignupForm from "./SignupForm";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <AuthLayout
      title="Create your organization"
      subtitle="Each organization gets its own private workspace: equipment catalog, vendors, RFQs, orders and users. You become its administrator."
      footer={<>Already have an account? <Link className="font-medium text-white underline" href="/login">Sign in</Link></>}
    >
      <SignupForm needsCode={!!process.env.ORG_SIGNUP_CODE} />
    </AuthLayout>
  );
}
