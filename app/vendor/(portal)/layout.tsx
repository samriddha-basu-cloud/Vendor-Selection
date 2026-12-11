import { LayoutDashboard, FileText, Send, Truck, Building } from "lucide-react";
import Shell from "@/components/Shell";
import { requireVendorPage } from "@/lib/auth";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const s = await requireVendorPage();
  const v = await one("SELECT v.status, o.name AS org_name, o.demo_key FROM vendors v JOIN organizations o ON o.id=v.org_id WHERE v.id=$1", [s.id]);
  const nav = [
    { href: "/vendor/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    { href: "/vendor/rfqs", label: "RFQs", icon: <FileText /> },
    { href: "/vendor/quotations", label: "My quotations", icon: <Send /> },
    { href: "/vendor/orders", label: "Purchase orders", icon: <Truck /> },
    { href: "/vendor/profile", label: "Company profile", icon: <Building /> },
  ];
  return (
    <Shell nav={nav} user={{ name: s.name, sub: `Supplier · ${v?.status ?? ""}` }} brand={{ title: "Vendor Portal", tag: `Buyer: ${v?.org_name ?? ""}` }} logoutUrl="/api/vendor-auth/logout" afterLogout="/vendor" tone="vendor" demo={s.demo ? { label: v?.org_name ?? "", caseKey: v?.demo_key ?? null } : undefined}>
      {v?.status === "pending" && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">Your registration is awaiting approval. Complete your company profile so the purchaser can review it; you can submit quotations once approved.</div>}
      {v?.status === "suspended" && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-rose-200">Your account is suspended. Please contact the purchaser.</div>}
      {children}
    </Shell>
  );
}
