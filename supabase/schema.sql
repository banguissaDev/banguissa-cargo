-- ============================================================
-- Banguissa Cargo Logistics — Supabase Schema
-- Run this in the Supabase SQL editor
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Profiles (extends auth.users) ───────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name     TEXT NOT NULL DEFAULT '',
  role          TEXT NOT NULL DEFAULT 'client'
                  CHECK (role IN ('client', 'admin', 'superadmin')),
  company       TEXT,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  updated_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── Clients (company accounts) ───────────────────────────────
CREATE TABLE IF NOT EXISTS clients (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  contact_email TEXT,
  country       TEXT,
  profile_id    UUID REFERENCES profiles(id),
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- ── Shipments ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS shipments (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id      TEXT UNIQUE NOT NULL,
  client_id        UUID REFERENCES clients(id),
  owner_id         UUID REFERENCES profiles(id),
  origin_city      TEXT NOT NULL,
  origin_port      TEXT,
  destination_city TEXT NOT NULL,
  destination_port TEXT,
  transport_mode   TEXT NOT NULL
                     CHECK (transport_mode IN ('sea_freight','air_cargo','inland_transport','rail')),
  cargo_type       TEXT,
  gross_weight_kg  NUMERIC,
  container_type   TEXT,
  carrier          TEXT,
  value_usd        NUMERIC,
  status           TEXT NOT NULL DEFAULT 'ordered'
                     CHECK (status IN ('ordered','in_warehouse','in_transit',
                                       'customs','delivered','delayed',
                                       'pending','loading','at_sea')),
  progress_pct     INTEGER DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  estimated_arrival TIMESTAMPTZ,
  actual_arrival    TIMESTAMPTZ,
  notes            TEXT,
  created_at       TIMESTAMPTZ DEFAULT NOW(),
  updated_at       TIMESTAMPTZ DEFAULT NOW()
);

-- ── Tracking Events (activity log) ───────────────────────────
CREATE TABLE IF NOT EXISTS tracking_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id  UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  event_type   TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  location     TEXT,
  speed_knots  NUMERIC,
  occurred_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Tracking Positions (GPS log) ─────────────────────────────
CREATE TABLE IF NOT EXISTS tracking_positions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id   UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  latitude      NUMERIC NOT NULL,
  longitude     NUMERIC NOT NULL,
  location_name TEXT,
  recorded_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Documents ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS documents (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id  UUID REFERENCES shipments(id) ON DELETE CASCADE,
  doc_type     TEXT NOT NULL
                 CHECK (doc_type IN ('bill_of_lading','invoice',
                                     'customs_declaration','packing_list','certificate')),
  filename     TEXT NOT NULL,
  file_url     TEXT NOT NULL,
  uploaded_by  UUID REFERENCES profiles(id),
  uploaded_at  TIMESTAMPTZ DEFAULT NOW()
);

-- ── Invoices ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS invoices (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id  UUID REFERENCES shipments(id),
  client_id    UUID REFERENCES clients(id),
  amount_usd   NUMERIC NOT NULL,
  status       TEXT DEFAULT 'draft'
                 CHECK (status IN ('draft','sent','paid','overdue')),
  due_date     DATE,
  paid_at      TIMESTAMPTZ,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Auto-update timestamps ────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trg_shipments_updated_at
  BEFORE UPDATE ON shipments FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Auto-create profile on user signup ───────────────────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, company, avatar_url, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NEW.raw_user_meta_data->>'company',
    NEW.raw_user_meta_data->>'avatar_url',
    'client'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE profiles          ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients           ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments         ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_events   ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents         ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices          ENABLE ROW LEVEL SECURITY;

-- Helper function
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT role IN ('admin','superadmin')
  FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- profiles: user reads own; admin reads all
CREATE POLICY "profiles_select_own"   ON profiles FOR SELECT USING (id = auth.uid() OR is_admin());
CREATE POLICY "profiles_update_own"   ON profiles FOR UPDATE USING (id = auth.uid());
CREATE POLICY "profiles_insert_own"   ON profiles FOR INSERT WITH CHECK (id = auth.uid());

-- clients: admin full access; client sees own
CREATE POLICY "clients_admin_all"     ON clients FOR ALL USING (is_admin());
CREATE POLICY "clients_owner_select"  ON clients FOR SELECT USING (profile_id = auth.uid());

-- shipments: admin sees all; client sees own
CREATE POLICY "shipments_admin_all"   ON shipments FOR ALL USING (is_admin());
CREATE POLICY "shipments_owner_select" ON shipments FOR SELECT USING (owner_id = auth.uid());

-- tracking_events: inherit via shipment
CREATE POLICY "events_admin_all"      ON tracking_events FOR ALL USING (is_admin());
CREATE POLICY "events_owner_select"   ON tracking_events FOR SELECT
  USING (EXISTS (SELECT 1 FROM shipments s WHERE s.id = tracking_events.shipment_id AND s.owner_id = auth.uid()));

-- tracking_positions: inherit via shipment
CREATE POLICY "positions_admin_all"   ON tracking_positions FOR ALL USING (is_admin());
CREATE POLICY "positions_owner_select" ON tracking_positions FOR SELECT
  USING (EXISTS (SELECT 1 FROM shipments s WHERE s.id = tracking_positions.shipment_id AND s.owner_id = auth.uid()));

-- documents: admin full; client sees own
CREATE POLICY "docs_admin_all"        ON documents FOR ALL USING (is_admin());
CREATE POLICY "docs_owner_select"     ON documents FOR SELECT
  USING (EXISTS (SELECT 1 FROM shipments s WHERE s.id = documents.shipment_id AND s.owner_id = auth.uid()));

-- invoices: admin full; client sees own
CREATE POLICY "invoices_admin_all"    ON invoices FOR ALL USING (is_admin());
CREATE POLICY "invoices_owner_select" ON invoices FOR SELECT
  USING (EXISTS (SELECT 1 FROM clients c WHERE c.id = invoices.client_id AND c.profile_id = auth.uid()));

-- ============================================================
-- REALTIME (enable for live tracking)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE tracking_positions;
ALTER PUBLICATION supabase_realtime ADD TABLE tracking_events;
ALTER PUBLICATION supabase_realtime ADD TABLE shipments;

-- ============================================================
-- SEED DATA (sample shipments matching mockup)
-- ============================================================
-- NOTE: Run AFTER creating your first admin user via Supabase Auth
-- Then update the owner_id UUIDs accordingly

INSERT INTO shipments (tracking_id, origin_city, origin_port, destination_city, destination_port,
  transport_mode, cargo_type, gross_weight_kg, container_type, carrier,
  value_usd, status, progress_pct, estimated_arrival)
VALUES
  ('BGC-882910-SH', 'Shanghai',  'SHA Terminal', 'Lagos',      'LOS Port',  'sea_freight',     'Industrial Machinery',        14250, '40ft HQ',      'Maersk Line B-202', 124500, 'delayed',    65, NOW() + INTERVAL '19 days'),
  ('BGC-11920-FR',  'Marseille', 'MRS Terminal', 'Abidjan',    'ABJ Port',  'sea_freight',     'Container 40ft HQ',            8900, '40ft HQ',      'CMA CGM Horizon',   89200,  'in_transit', 82, NOW() + INTERVAL '3 days'),
  ('BGC-00921-DX',  'Dubai',     'DXB Airport',  'Casablanca', 'CMN Airport','air_cargo',      'Industrial Parts - Batch A',   2100, NULL,           'Emirates SkyCargo',  42300, 'customs',    90, '2023-10-21'),
  ('BGC-44810-AN',  'Antwerp',   'ANR Terminal', 'Dakar',      'DKR Port',  'sea_freight',     'Electronic Components',         5400, 'LCL',          'MSC Splendida',      38700, 'at_sea',     55, '2023-11-04'),
  ('BGC-77211-MT',  'Mumbai',    'BOM Port',     'Lomé',       'LFW Port',  'inland_transport','Solar Panels x200',            6200, NULL,           'DB Schenker',        67800, 'loading',    20, '2023-10-25'),
  ('BG-4920-XLT',   'Shenzhen',  'SZX Terminal', 'Luanda',     'LAD Port',  'sea_freight',     'Industrial Machinery Spares',  14250, '40ft HQ',     'Maersk Line B-202',  98000, 'in_transit', 48, '2023-10-28');
