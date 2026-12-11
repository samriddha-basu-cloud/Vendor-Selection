import { requireOrgPage, can } from "@/lib/auth";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { builderProps } from "@/lib/builder";
import RfqBuilder from "../RfqBuilder";

export default async function NewRfq() {
  const s = await requireOrgPage();
  if (!can.edit(s.role)) redirect("/rfqs");
  const props = await builderProps(s.orgId);
  return (
    <>
      <PageHeader title="New RFQ" subtitle="Define what you are buying, how bids will be scored, and who is invited." back={{ href: "/rfqs", label: "RFQs" }} />
      <RfqBuilder {...props} />
    </>
  );
}
