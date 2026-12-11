-- Vendor Selection / P2P evaluation schema (idempotent: safe to run on every deploy)

CREATE TABLE IF NOT EXISTS organizations (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  currency TEXT NOT NULL DEFAULT 'INR',
  rfq_prefix TEXT NOT NULL DEFAULT 'RFQ',
  po_prefix TEXT NOT NULL DEFAULT 'PO',
  industry TEXT,
  location TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  demo_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS org_settings (
  org_id INT NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value JSONB NOT NULL,
  PRIMARY KEY (org_id, key)
);

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'buyer',          -- admin | buyer | evaluator | viewer
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS standards (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT 'Other',          -- API | ASME | ASTM | TEMA | ISO | IEC | EN | IS | NACE | Other
  scope TEXT
);

CREATE TABLE IF NOT EXISTS equipment_categories (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  standards JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment_types (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES equipment_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  UNIQUE (category_id, name)
);

CREATE TABLE IF NOT EXISTS spec_templates (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES equipment_categories(id) ON DELETE CASCADE,
  type_id INT REFERENCES equipment_types(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit TEXT,
  data_type TEXT NOT NULL DEFAULT 'number',     -- number | text | select | boolean
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  rule TEXT NOT NULL DEFAULT 'min',             -- min | max | exact | higher_better | lower_better | boolean | compliance
  default_value TEXT,
  weight NUMERIC NOT NULL DEFAULT 5,
  mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  standard_ref TEXT,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cost_head_templates (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  default_weight NUMERIC NOT NULL DEFAULT 5,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS term_templates (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general',     -- general | commercial | legal | hse
  title TEXT NOT NULL,
  description TEXT,
  expected_value TEXT,
  response_type TEXT NOT NULL DEFAULT 'accept', -- accept | numeric_higher | numeric_lower
  unit TEXT,
  weight NUMERIC NOT NULL DEFAULT 5,
  mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  loading_percent NUMERIC NOT NULL DEFAULT 0,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS vendors (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT,
  website TEXT,
  address TEXT,
  city TEXT,
  country TEXT,
  tax_id TEXT,
  year_established INT,
  annual_turnover NUMERIC,
  employees INT,
  manufacturing_capacity TEXT,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  experience TEXT,
  status TEXT NOT NULL DEFAULT 'pending',       -- pending | approved | suspended | blacklisted
  org_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rfqs (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  rfq_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT,
  category_id INT REFERENCES equipment_categories(id) ON DELETE SET NULL,
  type_id INT REFERENCES equipment_types(id) ON DELETE SET NULL,
  category_name TEXT,
  type_name TEXT,
  quantity NUMERIC NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'Nos',
  plant_location TEXT,
  delivery_location TEXT,
  incoterm TEXT,
  currency TEXT NOT NULL DEFAULT 'INR',
  estimated_budget NUMERIC,
  required_delivery_date DATE,
  bid_due_date TIMESTAMPTZ,
  validity_days INT NOT NULL DEFAULT 90,
  status TEXT NOT NULL DEFAULT 'draft',         -- draft | published | evaluation | awarded | closed | cancelled
  visibility TEXT NOT NULL DEFAULT 'invited',   -- invited | open
  disclose_weights BOOLEAN NOT NULL DEFAULT FALSE,
  required_certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  method TEXT NOT NULL DEFAULT 'weighted',      -- weighted | topsis | l1
  weights JSONB NOT NULL DEFAULT '{}'::jsonb,
  tech_threshold NUMERIC NOT NULL DEFAULT 60,
  tie_threshold NUMERIC NOT NULL DEFAULT 2,
  tie_breakers JSONB NOT NULL DEFAULT '["technical","cost","terms","performance","delivery"]'::jsonb,
  strict_mandatory BOOLEAN NOT NULL DEFAULT TRUE,
  exclude_expired BOOLEAN NOT NULL DEFAULT FALSE,
  awarded_quotation_id INT,
  award_justification TEXT,
  evaluation_snapshot JSONB,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  awarded_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS rfq_specs (
  id SERIAL PRIMARY KEY,
  rfq_id INT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit TEXT,
  data_type TEXT NOT NULL DEFAULT 'number',
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  rule TEXT NOT NULL DEFAULT 'min',
  required_value TEXT,
  weight NUMERIC NOT NULL DEFAULT 5,
  mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  standard_ref TEXT,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rfq_cost_heads (
  id SERIAL PRIMARY KEY,
  rfq_id INT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  weight NUMERIC NOT NULL DEFAULT 5,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rfq_terms (
  id SERIAL PRIMARY KEY,
  rfq_id INT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  description TEXT,
  expected_value TEXT,
  response_type TEXT NOT NULL DEFAULT 'accept',
  unit TEXT,
  weight NUMERIC NOT NULL DEFAULT 5,
  mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  loading_percent NUMERIC NOT NULL DEFAULT 0,
  sort INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS rfq_vendors (
  rfq_id INT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  vendor_id INT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'invited',       -- invited | viewed | submitted | declined
  invited_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  viewed_at TIMESTAMPTZ,
  revision_until TIMESTAMPTZ,
  PRIMARY KEY (rfq_id, vendor_id)
);

CREATE TABLE IF NOT EXISTS quotations (
  id SERIAL PRIMARY KEY,
  rfq_id INT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  vendor_id INT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  revision INT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',         -- draft | submitted | withdrawn | awarded | not_awarded
  currency TEXT,
  total_amount NUMERIC,
  delivery_weeks NUMERIC,
  validity_days_vendor INT,
  validity_days_org INT,
  validity_days_agreed INT,
  validity_status TEXT NOT NULL DEFAULT 'proposed', -- proposed | countered | agreed
  valid_until DATE,
  technical_notes TEXT,
  commercial_notes TEXT,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (rfq_id, vendor_id)
);

CREATE TABLE IF NOT EXISTS quote_specs (
  quotation_id INT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  spec_id INT NOT NULL REFERENCES rfq_specs(id) ON DELETE CASCADE,
  offered_value TEXT,
  compliance TEXT,                               -- comply | deviate | not_comply
  remarks TEXT,
  eval_score NUMERIC,
  eval_comment TEXT,
  PRIMARY KEY (quotation_id, spec_id)
);

CREATE TABLE IF NOT EXISTS quote_costs (
  quotation_id INT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  cost_head_id INT NOT NULL REFERENCES rfq_cost_heads(id) ON DELETE CASCADE,
  amount NUMERIC,
  remarks TEXT,
  PRIMARY KEY (quotation_id, cost_head_id)
);

CREATE TABLE IF NOT EXISTS quote_terms (
  quotation_id INT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  term_id INT NOT NULL REFERENCES rfq_terms(id) ON DELETE CASCADE,
  response TEXT,                                 -- accept | deviate | reject
  value TEXT,
  remarks TEXT,
  eval_score NUMERIC,
  eval_comment TEXT,
  PRIMARY KEY (quotation_id, term_id)
);

CREATE TABLE IF NOT EXISTS quotation_revisions (
  id SERIAL PRIMARY KEY,
  quotation_id INT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
  revision INT NOT NULL,
  total_amount NUMERIC,
  snapshot JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rfq_messages (
  id SERIAL PRIMARY KEY,
  rfq_id INT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
  vendor_id INT REFERENCES vendors(id) ON DELETE CASCADE, -- NULL = addendum broadcast to all vendors
  sender_type TEXT NOT NULL,                     -- org | vendor
  sender_name TEXT,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS purchase_orders (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  po_number TEXT NOT NULL UNIQUE,
  rfq_id INT REFERENCES rfqs(id) ON DELETE SET NULL,
  quotation_id INT REFERENCES quotations(id) ON DELETE SET NULL,
  vendor_id INT REFERENCES vendors(id) ON DELETE SET NULL,
  category_id INT,
  title TEXT,
  amount NUMERIC,
  currency TEXT,
  status TEXT NOT NULL DEFAULT 'issued',
  progress INT NOT NULL DEFAULT 0,
  expected_delivery DATE,
  delivered_on DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS po_events (
  id SERIAL PRIMARY KEY,
  po_id INT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  status TEXT,
  progress INT,
  note TEXT,
  actor_type TEXT,
  actor_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quality_records (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  vendor_id INT NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
  po_id INT REFERENCES purchase_orders(id) ON DELETE SET NULL,
  category_id INT REFERENCES equipment_categories(id) ON DELETE SET NULL,
  inspection_type TEXT NOT NULL,                 -- FAT | Hydrotest | NDT | Stage inspection | Final inspection | Site performance
  result TEXT NOT NULL,                          -- pass | conditional | fail
  score NUMERIC NOT NULL,
  ncr_count INT NOT NULL DEFAULT 0,
  inspector TEXT,
  remarks TEXT,
  inspected_on DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  org_id INT REFERENCES organizations(id) ON DELETE CASCADE,
  actor_type TEXT NOT NULL,
  actor_id INT,
  actor_name TEXT,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id INT,
  rfq_id INT,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quotations_rfq ON quotations(rfq_id);
CREATE INDEX IF NOT EXISTS idx_quotations_vendor ON quotations(vendor_id);
CREATE INDEX IF NOT EXISTS idx_rfq_specs_rfq ON rfq_specs(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_terms_rfq ON rfq_terms(rfq_id);
CREATE INDEX IF NOT EXISTS idx_rfq_cost_rfq ON rfq_cost_heads(rfq_id);
CREATE INDEX IF NOT EXISTS idx_audit_rfq ON audit_logs(rfq_id);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quality_vendor ON quality_records(vendor_id);
CREATE INDEX IF NOT EXISTS idx_spec_templates_cat ON spec_templates(category_id);

-- ---------------------------------------------------------------------------
-- Upgrades for databases created before multi-organization support
-- ---------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE standards ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE equipment_categories ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE equipment_types ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE spec_templates ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE cost_head_templates ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE term_templates ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE vendors ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE rfqs ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE purchase_orders ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE quality_records ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS org_id INT REFERENCES organizations(id) ON DELETE CASCADE;

ALTER TABLE equipment_categories DROP CONSTRAINT IF EXISTS equipment_categories_name_key;
ALTER TABLE standards DROP CONSTRAINT IF EXISTS standards_code_key;
ALTER TABLE cost_head_templates DROP CONSTRAINT IF EXISTS cost_head_templates_name_key;
ALTER TABLE vendors DROP CONSTRAINT IF EXISTS vendors_email_key;

CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_org_name ON equipment_categories(org_id, name);
CREATE UNIQUE INDEX IF NOT EXISTS uq_standards_org_code ON standards(org_id, code);
CREATE UNIQUE INDEX IF NOT EXISTS uq_cost_heads_org_name ON cost_head_templates(org_id, name);
CREATE UNIQUE INDEX IF NOT EXISTS uq_vendors_org_email ON vendors(org_id, email);
CREATE INDEX IF NOT EXISTS idx_users_org ON users(org_id);
CREATE INDEX IF NOT EXISTS idx_vendors_org ON vendors(org_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_org ON rfqs(org_id);
CREATE INDEX IF NOT EXISTS idx_po_org ON purchase_orders(org_id);
CREATE INDEX IF NOT EXISTS idx_quality_org ON quality_records(org_id);
CREATE INDEX IF NOT EXISTS idx_audit_org ON audit_logs(org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_categories_org ON equipment_categories(org_id);
CREATE INDEX IF NOT EXISTS idx_spec_templates_org ON spec_templates(org_id);
