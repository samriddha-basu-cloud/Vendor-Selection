import { LayoutDashboard, FileText, Users, Truck, LineChart, Boxes, ScrollText, History, Settings } from "lucide-react";
import Shell from "@/components/Shell";
import { requireOrgPage } from "@/lib/auth";
import { getSetting } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function OrgLayout({ children }: { children: React.ReactNode }) {
  const s = await requireOrgPage();
  const org = await getSetting<{ name?: string }>("organization", {});
  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    { href: "/rfqs", label: "RFQs & Evaluations", icon: <FileText /> },
    { href: "/vendors", label: "Vendors", icon: <Users /> },
    { href: "/orders", label: "Purchase Orders", icon: <Truck /> },
    { href: "/analytics", label: "History & Analytics", icon: <LineChart /> },
    { href: "/catalog", label: "Equipment Catalog", icon: <Boxes /> },
    { href: "/library", label: "T&C and Cost Library", icon: <ScrollText /> },
    { href: "/audit", label: "Audit Trail", icon: <History /> },
    { href: "/settings", label: "Settings & Users", icon: <Settings /> },
  ];
  return (
    <Shell
      nav={nav}
      user={{ name: s.name, sub: `${s.role} · ${org.name || "Organization"}` }}
      brand={{ title: "VendorSelect", tag: org.name || "Procurement portal" }}
      logoutUrl="/api/auth/logout"
      afterLogout="/login"
    >
      {children}
    </Shell>
  );
}
