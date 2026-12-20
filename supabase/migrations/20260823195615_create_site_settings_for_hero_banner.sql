/*
# Create site_settings table for Hero Banner Manager

1. Purpose
   - Stores platform-wide configuration key/value pairs.
   - First use case: the Hero Banner Manager — the admin uploads an image to
     Supabase Storage, and its public URL is stored here under the key
     `hero_banner_url`. The homepage reads this row and, if present, uses it
     as the hero background image instead of the default illustration.

2. New Tables
   - `site_settings`
     - `id` (uuid, primary key)
     - `key` (text, unique, not null) — the setting name, e.g. `hero_banner_url`
     - `value` (text, not null) — the setting value, e.g. the public URL of the uploaded image
     - `updated_at` (timestamptz, auto-updated via trigger)
     - `updated_by` (uuid, nullable) — the admin user who last changed the setting

3. Security
   - RLS enabled on `site_settings`.
   - SELECT is public (`TO anon, authenticated`) so the homepage can read the
     active banner URL without authentication — this is intentional public data.
   - INSERT / UPDATE / DELETE are restricted to platform admins only, verified
     by checking the `platform_admins` table.

4. Storage
   - Creates a public storage bucket `hero-banners` for uploaded banner images.
   - Storage policies allow public read, and admin-only write/delete.

5. Notes
   - The existing `update_updated_at_column()` trigger function is reused for
     the `updated_at` column.
   - Idempotent: safe to re-run.
*/

-- ============================================================
-- Step 1: Create site_settings table
-- ============================================================
CREATE TABLE IF NOT EXISTS site_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

-- site_settings: public SELECT (homepage reads this without auth)
DROP POLICY IF EXISTS "site_settings_select_all" ON site_settings;
CREATE POLICY "site_settings_select_all"
  ON site_settings FOR SELECT
  TO anon, authenticated USING (true);

-- site_settings: platform admin INSERT
DROP POLICY IF EXISTS "site_settings_insert_admin" ON site_settings;
CREATE POLICY "site_settings_insert_admin"
  ON site_settings FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- site_settings: platform admin UPDATE
DROP POLICY IF EXISTS "site_settings_update_admin" ON site_settings;
CREATE POLICY "site_settings_update_admin"
  ON site_settings FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- site_settings: platform admin DELETE
DROP POLICY IF EXISTS "site_settings_delete_admin" ON site_settings;
CREATE POLICY "site_settings_delete_admin"
  ON site_settings FOR DELETE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

-- ============================================================
-- Step 2: updated_at trigger
-- ============================================================
DROP TRIGGER IF EXISTS site_settings_updated_at ON site_settings;
CREATE TRIGGER site_settings_updated_at
  BEFORE UPDATE ON site_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- Step 3: Storage bucket for hero banners
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('hero-banners', 'hero-banners', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies: public read, admin write/delete
DROP POLICY IF EXISTS "hero_banners_public_read" ON storage.objects;
CREATE POLICY "hero_banners_public_read"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'hero-banners');

DROP POLICY IF EXISTS "hero_banners_admin_insert" ON storage.objects;
CREATE POLICY "hero_banners_admin_insert"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'hero-banners'
    AND EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

DROP POLICY IF EXISTS "hero_banners_admin_update" ON storage.objects;
CREATE POLICY "hero_banners_admin_update"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'hero-banners'
    AND EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  )
  WITH CHECK (
    bucket_id = 'hero-banners'
    AND EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );

DROP POLICY IF EXISTS "hero_banners_admin_delete" ON storage.objects;
CREATE POLICY "hero_banners_admin_delete"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'hero-banners'
    AND EXISTS (SELECT 1 FROM platform_admins pa WHERE pa.id = auth.uid())
  );
