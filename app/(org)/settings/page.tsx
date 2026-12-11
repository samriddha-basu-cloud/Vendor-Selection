import { q, getSetting } from "@/lib/db";
import { requireOrgPage } from "@/lib/auth";
import { PageHeader, Card } from "@/components/ui";
import { OrgForm, DefaultsForm, UsersTable } from "./SettingsForms";
import ChangePassword from "./ChangePassword";

export default async function SettingsPage() {
  const s = await requireOrgPage();
  const admin = s.role === "admin";
  const [org, defaults, users] = await Promise.all([
    getSetting<any>("organization", {}),
    getSetting<any>("evaluation_defaults", { main: { technical: 45, cost: 40, terms: 15 }, techSub: { specs: 70, qualification: 15, performance: 15 } }),
    admin ? q("SELECT id, name, email, role, active FROM users ORDER BY id") : Promise.resolve([]),
  ]);
  return (
    <>
      <PageHeader title="Settings" subtitle={admin ? "Organization, evaluation defaults and team access" : "Your account"} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Organization"><OrgForm initial={org} disabled={!admin} /></Card>
        <Card title="Evaluation defaults"><DefaultsForm initial={defaults} disabled={!admin} /></Card>
        {admin && <Card title="Team members & roles" className="lg:col-span-2"><UsersTable users={users} me={s.id} /></Card>}
        <Card title="Change my password"><ChangePassword endpoint="/api/users/me" /></Card>
      </div>
    </>
  );
}
