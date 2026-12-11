import Link from "next/link";
import { Building2, Factory, ShieldCheck, Scale, LineChart, Truck } from "lucide-react";
import { getOrgSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function Home() {
  if (await getOrgSession()) redirect("/dashboard");
  const features = [
    { icon: <Factory />, t: "Dynamic equipment catalog", d: "Heat exchangers, vessels, columns, pumps, compressors and more – with types and API / ASME / ASTM spec templates you can extend." },
    { icon: <Scale />, t: "AHP-weighted evaluation", d: "Technical, P2P cost and terms & conditions scored and normalised; weighted-sum, TOPSIS and L1 methods side by side." },
    { icon: <ShieldCheck />, t: "Ties & trade-offs handled", d: "Tie bands with tie-breakers, Pareto analysis and weight sensitivity show exactly why a vendor wins." },
    { icon: <LineChart />, t: "Price & quality history", d: "Every quotation, revision, award and inspection is recorded for benchmarking future purchases." },
    { icon: <Truck />, t: "PO tracking to commissioning", d: "Follow each order from PO through fabrication, FAT, dispatch, erection and commissioning." },
    { icon: <Building2 />, t: "Separate vendor portal", d: "Vendors register, maintain profiles and certifications, answer RFQs and negotiate quotation validity." },
  ];
  return (
    <div className="min-h-screen bg-gradient-to-br from-brand-900 via-brand-800 to-slate-900 text-white">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:py-16">
        <div className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 font-bold">VS</div>
          <span className="text-lg font-semibold">VendorSelect</span>
        </div>
        <h1 className="mt-10 max-w-3xl text-3xl font-bold leading-tight sm:text-5xl">
          Vendor selection for chemical, petrochemical & refinery equipment
        </h1>
        <p className="mt-4 max-w-2xl text-base text-brand-100 sm:text-lg">
          Build RFQs from engineering standards, collect structured quotations, and rank vendors on technical merit, total P2P cost and contractual terms.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Link href="/login" className="rounded-2xl bg-white p-5 text-slate-800 shadow-lg transition hover:-translate-y-0.5">
            <div className="text-xs font-semibold uppercase tracking-wide text-brand-700">Organization</div>
            <div className="mt-1 text-xl font-semibold">Procurement portal →</div>
            <div className="mt-1 text-sm text-slate-500">Buyers, engineers and evaluators sign in here.</div>
          </Link>
          <Link href="/vendor" className="rounded-2xl bg-white/10 p-5 ring-1 ring-white/20 transition hover:-translate-y-0.5 hover:bg-white/15">
            <div className="text-xs font-semibold uppercase tracking-wide text-brand-200">Suppliers</div>
            <div className="mt-1 text-xl font-semibold">Vendor portal →</div>
            <div className="mt-1 text-sm text-brand-100">Register, respond to RFQs and track your orders.</div>
          </Link>
        </div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.t} className="rounded-xl bg-white/5 p-4 ring-1 ring-white/10">
              <div className="h-6 w-6 text-brand-200 [&>svg]:h-6 [&>svg]:w-6">{f.icon}</div>
              <div className="mt-2 font-semibold">{f.t}</div>
              <div className="mt-1 text-sm text-slate-300">{f.d}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
