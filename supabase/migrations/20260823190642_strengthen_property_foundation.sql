/*
# Strengthen property data foundation

## Purpose
Make the existing property model fully ready for a future real BLM feed by:
1. Adding a `withdrawn_at` timestamp so we know when a property was withdrawn
2. Adding an `is_primary` boolean to property_images so the primary photo is explicit
3. Adding a database-level UNIQUE constraint on (agency_id, blm_property_id) so
   a feed can never create duplicate properties for the same agency
4. Clearing `last_feed_import_at` on demo properties so they don't falsely
   imply a BLM feed import occurred
5. Setting `withdrawn_at` on the one demo property that has status='withdrawn'

## Changes to properties
- Add `withdrawn_at` timestamptz (nullable)

## Changes to property_images
- Add `is_primary` boolean (default false)
- Add index on (property_id, is_primary) for fast primary lookups

## New constraint
- UNIQUE (agency_id, blm_property_id) WHERE blm_property_id IS NOT NULL
  This enforces the "one agency + one external property ID = one property" rule
  at the database level. The WHERE clause allows properties with no external ID
  (manually created listings) to coexist without conflict.

## Data fixes
- Clear last_feed_import_at on all demo properties (no real feed has been received)
- Set withdrawn_at on the withdrawn demo property

## Security
No new tables. RLS already covers the new columns. The unique constraint is
a data-integrity safeguard, not a security change.
*/

-- 1. Add withdrawn_at to properties
ALTER TABLE properties
  ADD COLUMN IF NOT EXISTS withdrawn_at timestamptz;

-- 2. Add is_primary to property_images
ALTER TABLE property_images
  ADD COLUMN IF NOT EXISTS is_primary boolean NOT NULL DEFAULT false;

-- 3. Mark existing primary images (position = 0) as is_primary = true
UPDATE property_images
SET is_primary = true
WHERE position = 0;

-- 4. Add unique constraint on (agency_id, blm_property_id)
--    This is the critical deduplication safeguard for future feed imports.
--    Drop the old non-unique index first to avoid redundancy.
DROP INDEX IF EXISTS idx_properties_blm_dedup;

CREATE UNIQUE INDEX IF NOT EXISTS idx_properties_blm_dedup
  ON properties (agency_id, blm_property_id)
  WHERE blm_property_id IS NOT NULL;

-- 5. Add index for primary image lookups
CREATE INDEX IF NOT EXISTS idx_property_images_primary
  ON property_images (property_id, is_primary)
  WHERE is_primary = true;

-- 6. Clear last_feed_import_at on demo properties — no real feed has been received
UPDATE properties
SET last_feed_import_at = NULL;

-- 7. Set withdrawn_at on the withdrawn demo property
UPDATE properties
SET withdrawn_at = updated_at
WHERE status = 'withdrawn' AND withdrawn_at IS NULL;
