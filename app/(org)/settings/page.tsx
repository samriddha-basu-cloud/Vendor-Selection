import { q, getSetting, getOrg } from "@/lib/db";
import { requireOrgPage } from "@/lib/auth";
import { PageHeader, Card } from "@/components/ui";
import { OrgForm, DefaultsForm, UsersTable } from "./SettingsForms";
import ChangePassword from "./ChangePassword";

export default async function SettingsPage() {
  const s = await requireOrgPage();
  const admin = s.role === "admin";
  const [org, defaults, users] = await Promise.all([
    getOrg(s.orgId),
    getSetting<any>(s.orgId, "evaluation_defaults", { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 } }),
    admin ? q("SELECT id, name, email, role, active FROM users WHERE org_id=$1 ORDER BY id", [s.orgId]) : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHeader title="Settings" subtitle={admin ? "Organization, evaluation defaults and team access" : "Your account"} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Organization"><OrgForm initial={{ name: org.name, currency: org.currency, rfqPrefix: org.rfq_prefix, poPrefix: org.po_prefix, industry: org.industry, location: org.location }} disabled={!admin || !!s.demo} /></Card>
        <Card title="Supplier registration link">
          <p className="mb-2 text-sm text-slate-600">Share this link with suppliers. They register directly into <b>{org.name}</b>, then appear under Vendors for approval.</p>
          <div className="break-all rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 ring-1 ring-slate-200">/vendor/register?org={org.slug}</div>
          <p className="mt-2 text-xs text-slate-500">Organization code: <b>{org.slug}</b> (suppliers can also type this on the registration page).</p>
        </Card>
        <Card title="Evaluation defaults"><DefaultsForm initial={defaults} disabled={!admin} /></Card>
        {admin && <Card title="Team members & roles" className="lg:col-span-2"><UsersTable users={users} me={s.id} /></Card>}
        <Card title="Change my password"><ChangePassword endpoint="/api/users/me" /></Card>
      </div>
    </>
  );
}
