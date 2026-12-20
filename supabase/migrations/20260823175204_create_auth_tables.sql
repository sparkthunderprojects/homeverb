/*
# Create Homeverb auth tables

1. New Tables
- `agents` — stores agent profiles (name, branch, phone, email, slug)
- `agent_users` — links auth.users to agents (one row per auth user who is an agent)
- `platform_admins` — links auth.users to platform admin profiles (super admins)
2. Security
- Enable RLS on all three tables.
- `agents`: SELECT is public (anyone can view agent profiles); INSERT/UPDATE/DELETE restricted to the linked agent_user.
- `agent_users`: a user can read/update only their own row (auth.uid() = id). No self-referencing subqueries.
- `platform_admins`: a user can read/update only their own row (auth.uid() = id).
3. Notes
- agent_users.id is the same uuid as auth.users.id (1:1 relationship), so ownership check is simply auth.uid() = id with no subquery needed.
- platform_admins.id is also the same uuid as auth.users.id.
- Tables are created first, then cross-referencing policies are added in a second step.
*/

-- Step 1: Create all tables first

CREATE TABLE IF NOT EXISTS agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  branch_name text,
  phone text,
  email text,
  slug text UNIQUE NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agents ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS agent_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_id uuid REFERENCES agents(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'agent',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agent_users ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS platform_admins (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;

-- Step 2: Add policies

-- agents: anyone (including anon) can read agent profiles
DROP POLICY IF EXISTS "agents_select_all" ON agents;
CREATE POLICY "agents_select_all"
  ON agents FOR SELECT
  TO anon, authenticated USING (true);

-- agents: only the linked agent_user can insert/update/delete their agent profile
DROP POLICY IF EXISTS "agents_insert_own" ON agents;
CREATE POLICY "agents_insert_own"
  ON agents FOR INSERT
  TO authenticated WITH CHECK (
    EXISTS (
      SELECT 1 FROM agent_users au
      WHERE au.id = auth.uid() AND au.agent_id = agents.id
    )
  );

DROP POLICY IF EXISTS "agents_update_own" ON agents;
CREATE POLICY "agents_update_own"
  ON agents FOR UPDATE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM agent_users au
      WHERE au.id = auth.uid() AND au.agent_id = agents.id
    )
  ) WITH CHECK (
    EXISTS (
      SELECT 1 FROM agent_users au
      WHERE au.id = auth.uid() AND au.agent_id = agents.id
    )
  );

DROP POLICY IF EXISTS "agents_delete_own" ON agents;
CREATE POLICY "agents_delete_own"
  ON agents FOR DELETE
  TO authenticated USING (
    EXISTS (
      SELECT 1 FROM agent_users au
      WHERE au.id = auth.uid() AND au.agent_id = agents.id
    )
  );

-- agent_users: 1:1 with auth.users (id = auth.users.id), ownership is simply auth.uid() = id
DROP POLICY IF EXISTS "agent_users_select_own" ON agent_users;
CREATE POLICY "agent_users_select_own"
  ON agent_users FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "agent_users_update_own" ON agent_users;
CREATE POLICY "agent_users_update_own"
  ON agent_users FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- platform_admins: 1:1 with auth.users (id = auth.users.id), ownership is simply auth.uid() = id
DROP POLICY IF EXISTS "platform_admins_select_own" ON platform_admins;
CREATE POLICY "platform_admins_select_own"
  ON platform_admins FOR SELECT
  TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "platform_admins_update_own" ON platform_admins;
CREATE POLICY "platform_admins_update_own"
  ON platform_admins FOR UPDATE
  TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- Index for agent_users.agent_id lookups
CREATE INDEX IF NOT EXISTS idx_agent_users_agent_id ON agent_users(agent_id);
