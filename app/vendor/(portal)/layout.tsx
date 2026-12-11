import { LayoutDashboard, FileText, Send, Truck, Building } from "lucide-react";
import Shell from "@/components/Shell";
import { requireVendorPage } from "@/lib/auth";
import { one } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const s = await requireVendorPage();
  const v = await one("SELECT status FROM vendors WHERE id=$1", [s.id]);
  const nav = [
    { href: "/vendor/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    { href: "/vendor/rfqs", label: "RFQs", icon: <FileText /> },
    { href: "/vendor/quotations", label: "My quotations", icon: <Send /> },
    { href: "/vendor/orders", label: "Purchase orders", icon: <Truck /> },
    { href: "/vendor/profile", label: "Company profile", icon: <Building /> },
  ];
  return (
    <Shell nav={nav} user={{ name: s.name, sub: `Supplier · ${v?.status ?? ""}` }} brand={{ title: "Vendor Portal", tag: "VendorSelect" }} logoutUrl="/api/vendor-auth/logout" afterLogout="/vendor">
      {v?.status === "pending" && <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-amber-200">Your registration is awaiting approval. Complete your company profile so the purchaser can review it; you can submit quotations once approved.</div>}
      {v?.status === "suspended" && <div className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800 ring-1 ring-rose-200">Your account is suspended. Please contact the purchaser.</div>}
      {children}
    </Shell>
  );
}
