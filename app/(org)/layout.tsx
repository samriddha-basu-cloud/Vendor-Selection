import { LayoutDashboard, FileText, Users, Truck, LineChart, Boxes, ScrollText, History, Settings } from "lucide-react";
import Shell from "@/components/Shell";
import { requireOrgPage } from "@/lib/auth";
import { getOrg } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function OrgLayout({ children }: { children: React.ReactNode }) {
  const s = await requireOrgPage();
  const org = await getOrg(s.orgId);
  const nav = [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard />, group: "Procurement" },
    { href: "/rfqs", label: "RFQs & Evaluations", icon: <FileText />, group: "Procurement" },
    { href: "/vendors", label: "Vendors", icon: <Users />, group: "Procurement" },
    { href: "/orders", label: "Purchase Orders", icon: <Truck />, group: "Procurement" },
    { href: "/analytics", label: "History & Analytics", icon: <LineChart />, group: "Insights" },
    { href: "/audit", label: "Audit Trail", icon: <History />, group: "Insights" },
    { href: "/catalog", label: "Equipment Catalog", icon: <Boxes />, group: "Configuration" },
    { href: "/library", label: "T&C and Cost Library", icon: <ScrollText />, group: "Configuration" },
    { href: "/settings", label: "Settings & Users", icon: <Settings />, group: "Configuration" },
  ];
  return (
    <Shell
      nav={nav}
      user={{ name: s.name, sub: `${s.role} · ${org.name}` }}
      brand={{ title: "VendorSelect", tag: org.name }}
      demo={s.demo ? { label: org.name, caseKey: org.demo_key } : undefined}
      logoutUrl="/api/auth/logout"
      afterLogout="/login"
    >
      {children}
    </Shell>
  );
}
