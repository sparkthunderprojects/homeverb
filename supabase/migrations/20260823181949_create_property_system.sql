/*
# Create Homeverb property system foundation

## Purpose
Build the property database for a UK property portal that receives listings from BLM feeds.
Properties belong to agencies (the existing `agents` table) via branches, and can be
imported automatically from BLM feed data without creating duplicates.

## New Tables

### branches
- `id` (uuid, PK)
- `agency_id` (uuid, FK → agents.id) — the estate agency this branch belongs to
- `name` (text) — branch name (e.g. "Downtown Office")
- `blm_branch_id` (text, nullable) — the branch identifier used in BLM feed data
- `phone` (text, nullable)
- `email` (text, nullable)
- `created_at` (timestamptz)

### properties
- `id` (uuid, PK)
- `agency_id` (uuid, FK → agents.id) — which estate agency owns this property
- `branch_id` (uuid, FK → branches.id, nullable) — which branch listed it
- `blm_property_id` (text, nullable) — the unique ID from the BLM feed for deduplication
- `reference` (text, nullable) — agent's own reference number
- `listing_type` (text) — 'sale' or 'rent'
- `status` (text) — 'available', 'under_offer', 'sold', 'let', 'withdrawn'
- `price` (integer, nullable) — price in pounds (for sales) or per month (for rentals)
- `display_price` (text, nullable) — formatted price string for display
- `title` (text, nullable) — short title / headline
- `description` (text, nullable) — full marketing description
- `address_line_1` (text, nullable)
- `address_line_2` (text, nullable)
- `town` (text, nullable)
- `county` (text, nullable)
- `postcode` (text, nullable)
- `latitude` (numeric, nullable)
- `longitude` (numeric, nullable)
- `property_type` (text, nullable) — e.g. 'detached', 'semi-detached', 'flat', 'terraced'
- `bedrooms` (integer, nullable)
- `bathrooms` (integer, nullable)
- `reception_rooms` (integer, nullable)
- `floor_area_sqm` (integer, nullable)
- `plot_size_sqm` (integer, nullable)
- `epc_rating` (text, nullable) — energy performance certificate rating (A-G)
- `council_tax_band` (text, nullable)
- `tenure` (text, nullable) — 'freehold', 'leasehold', etc.
- `let_type` (text, nullable) — for rentals: 'long_let', 'short_let', 'student'
- `furnished` (text, nullable) — for rentals: 'furnished', 'part_furnished', 'unfurnished'
- `available_from` (date, nullable) — for rentals
- `let_fee` (text, nullable) — letting fee description
- `features` (jsonb, default '[]') — array of feature strings
- `created_at` (timestamptz)
- `updated_at` (timestamptz) — automatically updated on change
- `last_feed_import_at` (timestamptz, nullable) — when this property was last updated by a feed

### property_images
- `id` (uuid, PK)
- `property_id` (uuid, FK → properties.id ON DELETE CASCADE)
- `url` (text) — image URL
- `caption` (text, nullable)
- `position` (integer, default 0) — sort order, 0 = primary image
- `blm_image_id` (text, nullable) — for deduplication during feed updates
- `created_at` (timestamptz)

### blm_feeds
- `id` (uuid, PK)
- `agency_id` (uuid, FK → agents.id) — which agency this feed belongs to
- `name` (text) — human-readable feed name
- `feed_url` (text, nullable) — URL to the BLM feed file
- `feed_type` (text, default 'blm') — feed format type
- `is_active` (boolean, default true)
- `last_import_at` (timestamptz, nullable)
- `last_import_status` (text, nullable) — 'success', 'error', 'partial'
- `last_import_message` (text, nullable)
- `last_property_count` (integer, nullable)
- `created_at` (timestamptz)

### blm_feed_logs
- `id` (uuid, PK)
- `feed_id` (uuid, FK → blm_feeds.id ON DELETE CASCADE)
- `status` (text) — 'success', 'error', 'partial'
- `message` (text, nullable)
- `properties_processed` (integer, default 0)
- `properties_created` (integer, default 0)
- `properties_updated` (integer, default 0)
- `properties_withdrawn` (integer, default 0)
- `images_processed` (integer, default 0)
- `created_at` (timestamptz)

## Modified Tables
None — existing `agents`, `agent_users`, `platform_admins` are unchanged.

## Security (RLS)

### branches
- SELECT: public (anon + authenticated) — anyone can see branch info
- INSERT/UPDATE/DELETE: only the agent_user linked to the branch's agency
- Platform admins can do everything (via EXISTS check on platform_admins)

### properties
- SELECT: public (anon + authenticated) — anyone can browse listings
- INSERT/UPDATE/DELETE: only the agent_user linked to the property's agency, or a platform admin

### property_images
- SELECT: public — anyone can see property photos
- INSERT/UPDATE/DELETE: only the agent or admin who owns the parent property

### blm_feeds
- SELECT: only the agent who owns the feed, or a platform admin
- INSERT/UPDATE/DELETE: same

### blm_feed_logs
- SELECT: only the agent who owns the feed, or a platform admin
- INSERT: only the agent who owns the feed, or a platform admin (for feed processing)
- UPDATE/DELETE: restricted to platform admins

## Important Notes
1. The `agents` table already exists and represents estate agencies. The new `branches` table
   extends it so a single agency can have multiple branches.
2. `blm_property_id` + `agency_id` together form the deduplication key — when a feed
   sends an updated property, the system matches on these two fields and updates the
   existing row instead of creating a duplicate.
3. The `updated_at` column is auto-managed by a trigger.
4. Properties have `status` to track the lifecycle: available → under_offer → sold/let,
   or withdrawn. Feed updates can change this status.
5. `listing_type` distinguishes sales ('sale') from rentals ('rent').
6. `features` is a JSONB array for flexible feature lists (e.g. ["Garage", "Garden", "Parking"]).
7. The `blm_feeds` and `blm_feed_logs` tables track feed configuration and import history.
*/

-- ============================================================
-- Step 1: Create branches table
-- ============================================================
CREATE TABLE IF NOT EXISTS branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  name text NOT NULL,
  blm_branch_id text,
  phone text,
  email text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE branches ENABLE ROW LEVEL SECURITY;

-- branches: public SELECT
DROP POLICY IF EXISTS "branches_select_all" ON branches;
CREATE POLICY "branches_select_all"
  ON branches FOR SELECT
  TO anon, authenticated USING (true);

-- branches: agent owner or platform admin can INSERT
DROP POLICY IF EXISTS "branches_insert_own_agency" ON branches;
CREATE POLICY "branches_insert_own_agency"
  ON branches FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = branches.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- branches: agent owner or platform admin can UPDATE
DROP POLICY IF EXISTS "branches_update_own_agency" ON branches;
CREATE POLICY "branches_update_own_agency"
  ON branches FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = branches.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = branches.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- branches: agent owner or platform admin can DELETE
DROP POLICY IF EXISTS "branches_delete_own_agency" ON branches;
CREATE POLICY "branches_delete_own_agency"
  ON branches FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = branches.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- ============================================================
-- Step 2: Create properties table
-- ============================================================
CREATE TABLE IF NOT EXISTS properties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  branch_id uuid REFERENCES branches(id) ON DELETE SET NULL,
  blm_property_id text,
  reference text,
  listing_type text NOT NULL DEFAULT 'sale' CHECK (listing_type IN ('sale', 'rent')),
  status text NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'under_offer', 'sold', 'let', 'withdrawn')),
  price integer,
  display_price text,
  title text,
  description text,
  address_line_1 text,
  address_line_2 text,
  town text,
  county text,
  postcode text,
  latitude numeric(9,6),
  longitude numeric(9,6),
  property_type text,
  bedrooms integer,
  bathrooms integer,
  reception_rooms integer,
  floor_area_sqm integer,
  plot_size_sqm integer,
  epc_rating text,
  council_tax_band text,
  tenure text,
  let_type text,
  furnished text,
  available_from date,
  let_fee text,
  features jsonb DEFAULT '[]'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  last_feed_import_at timestamptz
);

ALTER TABLE properties ENABLE ROW LEVEL SECURITY;

-- properties: public SELECT (anyone can browse listings)
DROP POLICY IF EXISTS "properties_select_all" ON properties;
CREATE POLICY "properties_select_all"
  ON properties FOR SELECT
  TO anon, authenticated USING (true);

-- properties: agent owner or platform admin can INSERT
DROP POLICY IF EXISTS "properties_insert_own_agency" ON properties;
CREATE POLICY "properties_insert_own_agency"
  ON properties FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = properties.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- properties: agent owner or platform admin can UPDATE
DROP POLICY IF EXISTS "properties_update_own_agency" ON properties;
CREATE POLICY "properties_update_own_agency"
  ON properties FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = properties.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = properties.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- properties: agent owner or platform admin can DELETE
DROP POLICY IF EXISTS "properties_delete_own_agency" ON properties;
CREATE POLICY "properties_delete_own_agency"
  ON properties FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = properties.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- ============================================================
-- Step 3: Create property_images table
-- ============================================================
CREATE TABLE IF NOT EXISTS property_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id uuid NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  url text NOT NULL,
  caption text,
  position integer NOT NULL DEFAULT 0,
  blm_image_id text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE property_images ENABLE ROW LEVEL SECURITY;

-- property_images: public SELECT
DROP POLICY IF EXISTS "property_images_select_all" ON property_images;
CREATE POLICY "property_images_select_all"
  ON property_images FOR SELECT
  TO anon, authenticated USING (true);

-- property_images: agent owner or platform admin can INSERT
DROP POLICY IF EXISTS "property_images_insert_own" ON property_images;
CREATE POLICY "property_images_insert_own"
  ON property_images FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM properties p
      JOIN agent_users au ON au.agent_id = p.agency_id
      WHERE p.id = property_images.property_id AND au.id = auth.uid()
    )
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- property_images: agent owner or platform admin can UPDATE
DROP POLICY IF EXISTS "property_images_update_own" ON property_images;
CREATE POLICY "property_images_update_own"
  ON property_images FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM properties p
      JOIN agent_users au ON au.agent_id = p.agency_id
      WHERE p.id = property_images.property_id AND au.id = auth.uid()
    )
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM properties p
      JOIN agent_users au ON au.agent_id = p.agency_id
      WHERE p.id = property_images.property_id AND au.id = auth.uid()
    )
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- property_images: agent owner or platform admin can DELETE
DROP POLICY IF EXISTS "property_images_delete_own" ON property_images;
CREATE POLICY "property_images_delete_own"
  ON property_images FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM properties p
      JOIN agent_users au ON au.agent_id = p.agency_id
      WHERE p.id = property_images.property_id AND au.id = auth.uid()
    )
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- ============================================================
-- Step 4: Create blm_feeds table
-- ============================================================
CREATE TABLE IF NOT EXISTS blm_feeds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agency_id uuid NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  name text NOT NULL,
  feed_url text,
  feed_type text NOT NULL DEFAULT 'blm',
  is_active boolean NOT NULL DEFAULT true,
  last_import_at timestamptz,
  last_import_status text,
  last_import_message text,
  last_property_count integer,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE blm_feeds ENABLE ROW LEVEL SECURITY;

-- blm_feeds: agent owner or platform admin can SELECT
DROP POLICY IF EXISTS "blm_feeds_select_own" ON blm_feeds;
CREATE POLICY "blm_feeds_select_own"
  ON blm_feeds FOR SELECT
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = blm_feeds.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- blm_feeds: agent owner or platform admin can INSERT
DROP POLICY IF EXISTS "blm_feeds_insert_own" ON blm_feeds;
CREATE POLICY "blm_feeds_insert_own"
  ON blm_feeds FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = blm_feeds.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- blm_feeds: agent owner or platform admin can UPDATE
DROP POLICY IF EXISTS "blm_feeds_update_own" ON blm_feeds;
CREATE POLICY "blm_feeds_update_own"
  ON blm_feeds FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = blm_feeds.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = blm_feeds.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- blm_feeds: agent owner or platform admin can DELETE
DROP POLICY IF EXISTS "blm_feeds_delete_own" ON blm_feeds;
CREATE POLICY "blm_feeds_delete_own"
  ON blm_feeds FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM agent_users au WHERE au.id = auth.uid() AND au.agent_id = blm_feeds.agency_id)
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- ============================================================
-- Step 5: Create blm_feed_logs table
-- ============================================================
CREATE TABLE IF NOT EXISTS blm_feed_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feed_id uuid NOT NULL REFERENCES blm_feeds(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (status IN ('success', 'error', 'partial')),
  message text,
  properties_processed integer NOT NULL DEFAULT 0,
  properties_created integer NOT NULL DEFAULT 0,
  properties_updated integer NOT NULL DEFAULT 0,
  properties_withdrawn integer NOT NULL DEFAULT 0,
  images_processed integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE blm_feed_logs ENABLE ROW LEVEL SECURITY;

-- blm_feed_logs: agent owner or platform admin can SELECT
DROP POLICY IF EXISTS "blm_feed_logs_select_own" ON blm_feed_logs;
CREATE POLICY "blm_feed_logs_select_own"
  ON blm_feed_logs FOR SELECT
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM blm_feeds f
      JOIN agent_users au ON au.agent_id = f.agency_id
      WHERE f.id = blm_feed_logs.feed_id AND au.id = auth.uid()
    )
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- blm_feed_logs: agent owner or platform admin can INSERT
DROP POLICY IF EXISTS "blm_feed_logs_insert_own" ON blm_feed_logs;
CREATE POLICY "blm_feed_logs_insert_own"
  ON blm_feed_logs FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM blm_feeds f
      JOIN agent_users au ON au.agent_id = f.agency_id
      WHERE f.id = blm_feed_logs.feed_id AND au.id = auth.uid()
    )
    OR
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- blm_feed_logs: only platform admin can UPDATE
DROP POLICY IF EXISTS "blm_feed_logs_update_admin" ON blm_feed_logs;
CREATE POLICY "blm_feed_logs_update_admin"
  ON blm_feed_logs FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- blm_feed_logs: only platform admin can DELETE
DROP POLICY IF EXISTS "blm_feed_logs_delete_admin" ON blm_feed_logs;
CREATE POLICY "blm_feed_logs_delete_admin"
  ON blm_feed_logs FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- ============================================================
-- Step 6: Create updated_at trigger for properties
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS properties_updated_at ON properties;
CREATE TRIGGER properties_updated_at
  BEFORE UPDATE ON properties
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- Step 7: Indexes for performance
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_branches_agency_id ON branches(agency_id);
CREATE INDEX IF NOT EXISTS idx_properties_agency_id ON properties(agency_id);
CREATE INDEX IF NOT EXISTS idx_properties_branch_id ON properties(branch_id);
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_listing_type ON properties(listing_type);
CREATE INDEX IF NOT EXISTS idx_properties_town ON properties(town);
CREATE INDEX IF NOT EXISTS idx_properties_postcode ON properties(postcode);
CREATE INDEX IF NOT EXISTS idx_properties_blm_dedup ON properties(agency_id, blm_property_id);
CREATE INDEX IF NOT EXISTS idx_property_images_property_id ON property_images(property_id);
CREATE INDEX IF NOT EXISTS idx_blm_feeds_agency_id ON blm_feeds(agency_id);
CREATE INDEX IF NOT EXISTS idx_blm_feed_logs_feed_id ON blm_feed_logs(feed_id);
