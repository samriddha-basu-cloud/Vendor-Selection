# VendorSelect – vendor selection & P2P evaluation for chemical / petrochemical plants

A responsive web app (laptop and mobile) for selecting equipment vendors in chemical, petrochemical, refinery and gas plants. Vendors are scored on three pillars:

1. **Technical** – compliance with the specification (API / ASME / ASTM / TEMA based templates per equipment type), required certifications and past quality performance.
2. **P2P cost** – head-wise cost break-up (design, material, fabrication, inspection & testing, shifting to site, erection, commissioning, spares, …) with weights.
3. **Terms & conditions** – general, commercial, legal and HSE clauses (governing law, jurisdiction, arbitration, LDs, warranty, PBG, liability cap, …).

The three scores are normalised (0–100), weighted (directly or via **AHP pairwise comparison**) and ranked. Close calls and trade-offs are handled explicitly.

Pages and portals:

| Page | URL | Who |
|---|---|---|
| Landing page | `/` | Everyone |
| Create an organization | `/signup` | A new buying company (its first user becomes admin) |
| Procurement portal | `/login` → `/dashboard` | Buyers, engineers, evaluators, viewers, admins |
| Supplier portal | `/vendor` (registration: `/vendor/register?org=<code>`) | Suppliers |
| Case study 1 | `/case-studies/case1` (or a host ending in `-case1`) | Showcase: refinery heat exchangers, INR, weighted sum |
| Case study 2 | `/case-studies/case2` (or a host ending in `-case2`) | Showcase: specialty-chemical pumps, USD, TOPSIS |
| Comparison | `/why` (or a host ending in `-distinction`) | How it compares with SAP Ariba, Coupa, Blue Yonder |

### Multiple organizations
Every organization is a separate workspace with its own equipment catalog, T&C and cost-head library, vendors, RFQs, POs, inspections, audit trail and users. Roles: **admin** (everything plus users and settings), **buyer** (RFQs, awards, POs, catalog), **evaluator** (scoring, overrides, clarifications, inspections) and **viewer** (read-only). A supplier registers with each buyer separately using that buyer's link. If one email is registered with several buyers, the login asks which one to open. Set `ORG_SIGNUP_CODE` if you want to restrict who can create organizations.

### Case studies (read-only demo organizations)
On every deployment the build makes sure two fictional organizations exist: *Kaveri Refining & Petrochemicals* and *Meridian Specialty Chemicals*. Each has users for all four roles, 5–6 vendors with inspection history, and 6 RFQs across every status (draft → published → evaluation → awarded → closed, plus cancelled), with quotations, revisions, validity negotiation, overrides, clarifications, awards, POs and quality records. On the case-study pages, visitors can sign in with one click as a buyer, evaluator, admin or supplier. Those sessions are **read-only**: every write is blocked on the server. Set `DEMO_RESEED=1` for one deployment to rebuild both case studies with fresh dates.

---

## Features

**Equipment catalog (fully editable)**
- 21 equipment categories seeded: shell & tube / air-cooled / plate heat exchangers, pressure vessels & drums, distillation columns, reactors, storage tanks, centrifugal & PD pumps, compressors, fired heaters, boilers, valves, piping, agitators, filters, cooling towers, steam turbines, flare systems, instrumentation and motors.
- 130+ equipment types (e.g. TEMA AES / BEU / AKT, API 610 OH2 / BB2 / BB5 / VS6, API 650 floating roof…).
- 200+ spec parameters with units, scoring rule, default required value, weight, mandatory flag and governing standard.
- 75+ standards (API, ASME, ASTM, TEMA, NACE, IS, EN, IEC, ISO) and a configurable certification list.
- You can add, change or remove categories, types, parameters, standards, certifications, cost heads and T&C clauses from the app.

**RFQ builder (6-step wizard)** – basics → technical spec (pre-filled from the template, editable) → cost heads → terms → evaluation setup → vendors. You can save it as a draft or publish it. Historical price benchmarks for the category are shown while you build.

**Vendor portal**
- Self-registration, then approval by the organization. Vendor profile includes categories supplied, certifications, capacity and references.
- RFQ inbox: invited RFQs, plus open RFQs in the categories the vendor supplies.
- Structured quotation: an offered value and compliance declaration per spec, a price per cost head, and a response per clause. Drafts, submission, revisions (each one is kept) and withdrawal.
- **Quotation validity negotiation (T days):** the organization requests a validity period and the vendor proposes one. The organization can accept or counter, and the vendor can accept, re-propose or extend.
- Clarification Q&A, and addenda broadcast to all vendors.
- PO progress updates (fabrication, FAT, dispatch…).

**Evaluation engine** (`lib/scoring.ts`)
- Each spec rule is scored on its own terms: `min` (offer ≥ required), `max`, `exact`, relative `higher_better` / `lower_better`, `boolean` and compliance.
- Failing a mandatory spec or a mandatory term disqualifies the bid. You can turn this off per RFQ.
- **Technical cut-off:** the two-envelope approach. Bids below the threshold are not ranked commercially.
- **Price loading:** if a vendor leaves a cost head unpriced, it is loaded with the highest price quoted by the other bidders. Deviating from a clause adds that clause's loading % to the evaluated price.
- The cost score blends head-wise weighted scores with total evaluated price competitiveness (the split is configurable).
- Three methods are computed side by side. Weighted sum (QCBS), **TOPSIS** and **L1** (lowest evaluated cost among technically qualified bids). You choose which one decides the rank.
- **Tie band + tie-breakers:** vendors within *x* points of each other are treated as tied. The order is then decided by the tie-breakers you set: technical → cost → terms → past quality → delivery.
- **Pareto analysis** marks "efficient" bids, i.e. bids that no other bid beats or equals on all three pillars. This covers the "A is better on one pillar, B on another" case.
- **Weight sensitivity:** shows the range of each pillar weight over which the leader stays first, and the weight at which the ranking flips.
- Plain-language recommendation, with risks to close before award.
- Evaluators can override any line score (0–100) with a reason. Every override is audited.

**Award & purchase orders** – award with a justification, which is mandatory if the vendor is not rank 1. A PO is issued automatically, and the evaluation snapshot is frozen for the record. PO stages run from issue through design approval, material, fabrication, FAT, dispatch, delivery and erection to commissioning, with an overdue flag and on-time delivery KPIs.

**History & analytics** – price history per category (lowest / average / awarded vs. budget), typical delivery and unit price, vendor league table (win rate, quality, NCRs, on-time %), inspection outcomes. Quality and inspection records feed future technical scores automatically.

**Also included** – a dashboard with infographics, bid comparison sheets (technical / commercial / T&C), CSV comparative statement, print view, full audit trail, roles (admin / buyer / evaluator / viewer) and user management.

---

## Deploy on Vercel (free tier)

1. **Import the repo** in Vercel (New Project → this GitHub repo). The framework is detected as Next.js.
2. **Add a free Postgres database.** In the project, open **Storage → Create / Connect → Neon (Postgres) → Free plan** and connect it to the project. Vercel injects `DATABASE_URL` automatically. (Vercel Postgres is now provided through Neon in the Marketplace.)
3. **Add an environment variable** `SESSION_SECRET` set to a long random string (Settings → Environment Variables).
4. **Deploy, or redeploy** after connecting the DB. The build runs `scripts/migrate.mjs`, which creates all tables and seeds the catalog. It is safe to run on every deploy.
5. Open `https://<your-app>.vercel.app/signup` to create your organization and admin account. Data from before multi-organization support is moved into a default organization automatically.
6. Share `https://<your-app>.vercel.app/vendor/register?org=<your-code>` with suppliers. The code is shown under Settings.

**Showcase sub-domains.** Add extra domains to the same Vercel project (Settings → Domains), for example `<app>-case1.vercel.app`, `<app>-case2.vercel.app` and `<app>-distinction.vercel.app`. Any host whose first label is `case1`, `case2` or `distinction`, or ends with `-case1`, `-case2` or `-distinction`, opens that page at `/`. A host starting with `vendor.`, ending with `-suppliers`, or matching `VENDOR_HOST` serves the supplier portal.

## Run locally

```bash
npm install
npm run dev            # uses embedded Postgres (PGlite) in ./.pglite when DATABASE_URL is empty
# open http://localhost:3000/setup
```

To use a real Postgres, set `DATABASE_URL` in `.env.local`.

**Demo data (optional).** The demo script loads 4 vendors, 2 RFQs with quotations (one awarded and one in evaluation with a near-tie), a PO and inspection records:

```bash
BASE_URL=http://localhost:3000 ADMIN_EMAIL=admin@demo.local ADMIN_PASSWORD=admin12345 npm run demo
```

If the admin does not exist yet, the script creates it. The vendor logins are printed at the end. Don't run it against production unless you want sample records there.

## Tech

Next.js 16 (App Router, route handlers, `proxy.ts`), React 19, Tailwind CSS 4, Recharts, Postgres via `pg` (Neon in production) or PGlite locally, JWT cookie sessions (`jose`, `bcryptjs`).

```
app/(org)/…          organization portal pages
app/vendor/…         vendor portal pages
app/api/…            JSON API (org + vendor)
lib/scoring.ts       evaluation engine (pure TS)
lib/ahp.ts           AHP eigenvector + consistency ratio
scripts/schema.sql   database schema
seed/data.mjs        equipment, standards, cost heads, T&C library
```
