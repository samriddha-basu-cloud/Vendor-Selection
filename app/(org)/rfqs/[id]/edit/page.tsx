import { notFound, redirect } from "next/navigation";
import { requireOrgPage, can } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { builderProps } from "@/lib/builder";
import { loadRfqBundle } from "@/lib/evaluation";
import { q } from "@/lib/db";
import RfqBuilder from "../../RfqBuilder";

export default async function EditRfq({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireOrgPage();
  const { id } = await params;
  if (!can.edit(s.role)) redirect(`/rfqs/${id}`);
  const bundle = await loadRfqBundle(Number(id), s.orgId);
  if (!bundle) notFound();
  if (bundle.rfq.status !== "draft") redirect(`/rfqs/${id}`);
  const invited = (await q("SELECT vendor_id FROM rfq_vendors WHERE rfq_id=$1", [bundle.rfq.id])).map((r) => r.vendor_id);
  const props = await builderProps(s.orgId);
  return (
    <>
      <PageHeader title={`Edit ${bundle.rfq.rfq_number}`} subtitle="Drafts can be fully edited until published." back={{ href: `/rfqs/${id}`, label: bundle.rfq.title }} />
      <RfqBuilder {...props} existing={{ ...bundle, invited }} />
    </>
  );
}
