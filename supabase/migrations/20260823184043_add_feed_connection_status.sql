/*
# Add feed connection status

## Purpose
Track the real connection state of a BLM feed separately from import status.
A feed can be "configured" but not yet "connected" — we must not pretend it's
working when no real BLM feed has been linked.

## Changes to blm_feeds
- Add `connection_status` text column (default 'pending')
  Values: 'pending' (not yet connected), 'connected' (feed received at least once),
  'error' (last attempt failed), 'disconnected' (manually disconnected)
- Add `connection_url` text column — the actual BLM feed URL the agent provides
- Add `connection_notes` text column — agent notes about their feed setup
- Add `last_connection_attempt_at` timestamptz — when we last tried to fetch the feed

## Data update
- Set the existing demo feed to 'pending' since no real BLM feed is connected.
- Clear the fake last_import_status/last_import_at/last_property_count so the
  feed honestly shows as not yet connected.

## Security
No new tables. RLS already covers blm_feeds — agent owner and platform admin
can SELECT/UPDATE. The new columns inherit existing policies.
*/

ALTER TABLE blm_feeds
  ADD COLUMN IF NOT EXISTS connection_status text NOT NULL DEFAULT 'pending'
    CHECK (connection_status IN ('pending', 'connected', 'error', 'disconnected'));

ALTER TABLE blm_feeds
  ADD COLUMN IF NOT EXISTS connection_url text;

ALTER TABLE blm_feeds
  ADD COLUMN IF NOT EXISTS connection_notes text;

ALTER TABLE blm_feeds
  ADD COLUMN IF NOT EXISTS last_connection_attempt_at timestamptz;

-- Reset the demo feed to honest state: not yet connected
UPDATE blm_feeds
SET
  connection_status = 'pending',
  last_import_status = NULL,
  last_import_message = NULL,
  last_import_at = NULL,
  last_property_count = NULL
WHERE name = 'Primary BLM Feed';

-- Clear the demo feed log that claimed success
DELETE FROM blm_feed_logs
WHERE feed_id = (
  SELECT id FROM blm_feeds WHERE name = 'Primary BLM Feed' LIMIT 1
);
