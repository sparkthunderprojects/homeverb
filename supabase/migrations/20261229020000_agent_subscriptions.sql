-- Agent subscriptions (Stripe, Bacs Direct Debit). ADDITIVE ONLY. Switch is OFF by default.
-- Nothing here changes an agency's status, listings or feed. While agent_subscriptions_enabled = 'off', feed upload is allowed for everyone.

-- Settings (app_controls pattern). Defaults: switch off, no price id, 6 free months.
insert into homeverb.app_controls(key, value) values
  ('agent_subscriptions_enabled', 'off'),
  ('agent_subscriptions_price_id', ''),
  ('agent_subscriptions_tax_rate_id', ''),
  ('agent_subscriptions_free_months', '6')
on conflict (key) do nothing;

-- One row per agency: what Stripe last told us.
create table if not exists homeverb.agency_subscriptions (
  agent_id uuid primary key references homeverb.agents(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  status text not null default 'none',            -- Stripe status: trialing, active, past_due, canceled, incomplete, unpaid, paused, none
  quantity integer,
  trial_end timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  mandate_status text,                             -- active, inactive, pending (from Stripe mandate events)
  last_event text,
  last_event_at timestamptz,
  stripe_event_created timestamptz,                -- Stripe's own timestamp of the newest event applied (ignores older, out-of-order events)
  updated_at timestamptz not null default now()
);
alter table homeverb.agency_subscriptions enable row level security;
drop policy if exists agency_subscriptions_read on homeverb.agency_subscriptions;
create policy agency_subscriptions_read on homeverb.agency_subscriptions for select to authenticated using (
  exists (select 1 from homeverb.agent_users au where au.id = auth.uid() and au.agent_id = agency_subscriptions.agent_id)
  or exists (select 1 from homeverb.platform_admins pa where pa.id = auth.uid())
);
-- no insert/update/delete policies: only the SECURITY DEFINER functions below (and the service role) write.

-- Per-agency flags: grandfathered (keeps feed access whatever the switch says) and a manual grant with an optional end date.
create table if not exists homeverb.agency_billing_flags (
  agent_id uuid primary key references homeverb.agents(id) on delete cascade,
  grandfathered boolean not null default false,
  access_until timestamptz,                         -- manual "grant access" until this time (null = no manual grant)
  manual_grant boolean not null default false,      -- true = admin granted access (access_until null means no end date)
  free_from timestamptz,                            -- optional override of the date the free period counts from
  note text,
  updated_at timestamptz not null default now()
);
alter table homeverb.agency_billing_flags enable row level security;
drop policy if exists agency_billing_flags_read on homeverb.agency_billing_flags;
create policy agency_billing_flags_read on homeverb.agency_billing_flags for select to authenticated using (
  exists (select 1 from homeverb.agent_users au where au.id = auth.uid() and au.agent_id = agency_billing_flags.agent_id)
  or exists (select 1 from homeverb.platform_admins pa where pa.id = auth.uid())
);

-- Existing agencies keep their feed access: flag every agency that exists today as grandfathered.
-- This is a new table; no agency's own data or status is touched. The owner can untick any of these in Admin.
insert into homeverb.agency_billing_flags(agent_id, grandfathered, note)
select id, true, 'Existing when subscriptions were built (29 Dec 2026)' from homeverb.agents
on conflict (agent_id) do nothing;

-- ---------- helpers ----------
create or replace function homeverb.agent_billing_control(p_key text, p_default text default '')
returns text language sql stable security definer set search_path = homeverb, pg_catalog as
$$ select coalesce((select value from homeverb.app_controls where key = p_key), p_default) $$;
revoke all on function homeverb.agent_billing_control(text, text) from public, anon, authenticated;

create or replace function homeverb.agent_billing_on() returns boolean
language sql stable security definer set search_path = homeverb, pg_catalog as
$$ select homeverb.agent_billing_control('agent_subscriptions_enabled','off') = 'on' $$;
revoke all on function homeverb.agent_billing_on() from public, anon;
grant execute on function homeverb.agent_billing_on() to authenticated, service_role;

-- The one rule for "may this agency upload a feed?". Not callable from the browser.
create or replace function homeverb.agency_feed_allowed(p_agent uuid)
returns jsonb language plpgsql stable security definer set search_path = homeverb, pg_catalog as
$$
declare fl record; s record;
begin
  if not homeverb.agent_billing_on() then return jsonb_build_object('allowed', true, 'reason', 'switch_off'); end if;
  select * into fl from homeverb.agency_billing_flags where agent_id = p_agent;
  if found and fl.grandfathered then return jsonb_build_object('allowed', true, 'reason', 'grandfathered'); end if;
  if found and fl.manual_grant and (fl.access_until is null or fl.access_until > now()) then return jsonb_build_object('allowed', true, 'reason', 'granted'); end if;
  select * into s from homeverb.agency_subscriptions where agent_id = p_agent;
  if found and s.status in ('trialing','active') then return jsonb_build_object('allowed', true, 'reason', 'subscribed'); end if;
  return jsonb_build_object('allowed', false, 'reason', 'subscription_required');
end $$;
revoke all on function homeverb.agency_feed_allowed(uuid) from public, anon, authenticated;
grant execute on function homeverb.agency_feed_allowed(uuid) to service_role;

-- Used by the feed upload route (it only has the private key).
create or replace function homeverb.feed_gate_by_token(p_token text)
returns jsonb language plpgsql stable security definer set search_path = homeverb, pg_catalog as
$$
declare a uuid;
begin
  select agency_id into a from homeverb.blm_feeds where upload_token = p_token and is_active limit 1;
  if a is null then return jsonb_build_object('allowed', true, 'reason', 'unknown_key'); end if; -- the existing 401 path handles bad keys
  return homeverb.agency_feed_allowed(a);
end $$;
revoke all on function homeverb.feed_gate_by_token(text) from public;
grant execute on function homeverb.feed_gate_by_token(text) to anon, authenticated, service_role;

-- Is this signed-in user an owner or manager of the agency?
create or replace function homeverb.agency_billing_member(p_agent uuid)
returns boolean language sql stable security definer set search_path = homeverb, pg_catalog as
$$ select exists (select 1 from homeverb.agent_users au where au.id = auth.uid() and au.agent_id = p_agent and au.role in ('owner','manager')) $$;
revoke all on function homeverb.agency_billing_member(uuid) from public, anon;
grant execute on function homeverb.agency_billing_member(uuid) to authenticated, service_role;

-- Free period: starts on the agency's sign-up date (agents.created_at) unless an admin set a different date.
-- A per-branch join date is not stored anywhere reliable (branch rows are created by the first feed upload), so sign-up date is used.
create or replace function homeverb.agency_free_until(p_agent uuid)
returns timestamptz language sql stable security definer set search_path = homeverb, pg_catalog as
$$
  select coalesce(fl.free_from, a.created_at)
         + make_interval(months => greatest(0, coalesce(nullif(homeverb.agent_billing_control('agent_subscriptions_free_months','6'),'')::int, 6)))
  from homeverb.agents a left join homeverb.agency_billing_flags fl on fl.agent_id = a.id where a.id = p_agent
$$;
revoke all on function homeverb.agency_free_until(uuid) from public, anon, authenticated;
grant execute on function homeverb.agency_free_until(uuid) to service_role;

create or replace function homeverb.agency_branch_count(p_agent uuid)
returns integer language sql stable security definer set search_path = homeverb, pg_catalog as
$$ select greatest(1, (select count(*)::int from homeverb.branches where agency_id = p_agent)) $$;
revoke all on function homeverb.agency_branch_count(uuid) from public, anon, authenticated;
grant execute on function homeverb.agency_branch_count(uuid) to service_role;

-- What the dashboard needs: the signed-in agency's own state only.
create or replace function homeverb.my_agency_billing()
returns jsonb language plpgsql stable security definer set search_path = homeverb, pg_catalog as
$$
declare ag uuid; fl record; s record; gate jsonb; can_manage boolean;
begin
  select agent_id into ag from homeverb.agent_users where id = auth.uid() limit 1;
  if ag is null then return null; end if;
  select * into fl from homeverb.agency_billing_flags where agent_id = ag;
  select * into s from homeverb.agency_subscriptions where agent_id = ag;
  gate := homeverb.agency_feed_allowed(ag);
  can_manage := homeverb.agency_billing_member(ag);
  return jsonb_build_object(
    'agent_id', ag,
    'switch_on', homeverb.agent_billing_on(),
    'configured', homeverb.agent_billing_control('agent_subscriptions_price_id','') <> '',
    'allowed', (gate->>'allowed')::boolean,
    'reason', gate->>'reason',
    'grandfathered', coalesce(fl.grandfathered, false),
    'manual_grant', coalesce(fl.manual_grant, false),
    'access_until', fl.access_until,
    'status', coalesce(s.status, 'none'),
    'quantity', s.quantity,
    'trial_end', s.trial_end,
    'current_period_end', s.current_period_end,
    'cancel_at_period_end', coalesce(s.cancel_at_period_end, false),
    'mandate_status', s.mandate_status,
    'has_customer', s.stripe_customer_id is not null,
    'branches', homeverb.agency_branch_count(ag),
    'free_until', homeverb.agency_free_until(ag),
    'can_manage', can_manage
  );
end $$;
revoke all on function homeverb.my_agency_billing() from public, anon;
grant execute on function homeverb.my_agency_billing() to authenticated;

-- For the checkout edge function (called with the user's own token): everything it needs, only if the user may manage billing.
create or replace function homeverb.agency_checkout_info(p_agent uuid)
returns jsonb language plpgsql stable security definer set search_path = homeverb, pg_catalog as
$$
declare s record; fl record;
begin
  if not homeverb.agency_billing_member(p_agent) then return null; end if;
  select * into s from homeverb.agency_subscriptions where agent_id = p_agent;
  select * into fl from homeverb.agency_billing_flags where agent_id = p_agent;
  return jsonb_build_object(
    'switch_on', homeverb.agent_billing_on(),
    'price_id', homeverb.agent_billing_control('agent_subscriptions_price_id',''),
    'tax_rate_id', homeverb.agent_billing_control('agent_subscriptions_tax_rate_id',''),
    'quantity', homeverb.agency_branch_count(p_agent),
    'free_until', homeverb.agency_free_until(p_agent),
    'free_from_source', case when fl.free_from is not null then 'admin_date' else 'sign_up_date' end,
    'customer', s.stripe_customer_id,
    'status', coalesce(s.status, 'none'),
    'email', (select email from homeverb.agents where id = p_agent)
  );
end $$;
revoke all on function homeverb.agency_checkout_info(uuid) from public, anon;
grant execute on function homeverb.agency_checkout_info(uuid) to authenticated, service_role;

-- Written only by the Stripe webhook (service role). Ignores events older than the newest one applied.
create or replace function homeverb.agency_apply_subscription(
  p_agent uuid, p_status text, p_customer text, p_subscription text, p_quantity integer,
  p_trial_end timestamptz, p_period_end timestamptz, p_cancel_at_period_end boolean, p_event text, p_event_created timestamptz)
returns void language plpgsql security definer set search_path = homeverb, pg_catalog as
$$
begin
  if not exists (select 1 from homeverb.agents where id = p_agent) then return; end if;
  insert into homeverb.agency_subscriptions(agent_id, status) values (p_agent, 'none') on conflict (agent_id) do nothing;
  update homeverb.agency_subscriptions set
    stripe_customer_id = coalesce(p_customer, stripe_customer_id),
    stripe_subscription_id = coalesce(p_subscription, stripe_subscription_id),
    status = case when p_status is null then status
                  when stripe_event_created is not null and p_event_created is not null and p_event_created < stripe_event_created then status
                  else p_status end,
    quantity = case when stripe_event_created is not null and p_event_created is not null and p_event_created < stripe_event_created then quantity else coalesce(p_quantity, quantity) end,
    trial_end = case when p_status is null then trial_end else p_trial_end end,
    current_period_end = coalesce(p_period_end, current_period_end),
    cancel_at_period_end = coalesce(p_cancel_at_period_end, cancel_at_period_end),
    last_event = left(coalesce(p_event, last_event), 80), last_event_at = now(),
    stripe_event_created = case when p_status is null then stripe_event_created else greatest(coalesce(stripe_event_created, p_event_created), coalesce(p_event_created, stripe_event_created)) end,
    updated_at = now()
  where agent_id = p_agent;
end $$;
revoke all on function homeverb.agency_apply_subscription(uuid,text,text,text,integer,timestamptz,timestamptz,boolean,text,timestamptz) from public, anon, authenticated;
grant execute on function homeverb.agency_apply_subscription(uuid,text,text,text,integer,timestamptz,timestamptz,boolean,text,timestamptz) to service_role;

-- Invoice and mandate events, matched by Stripe customer id.
create or replace function homeverb.agency_billing_event(p_customer text, p_kind text, p_event_created timestamptz default null)
returns void language plpgsql security definer set search_path = homeverb, pg_catalog as
$$
begin
  update homeverb.agency_subscriptions set
    status = case when p_kind = 'invoice_failed' and status in ('active','trialing') then 'past_due' else status end,
    mandate_status = case p_kind when 'mandate_active' then 'active' when 'mandate_inactive' then 'inactive' when 'mandate_pending' then 'pending' else mandate_status end,
    last_event = left(p_kind, 80), last_event_at = now(), updated_at = now()
  where stripe_customer_id = p_customer;
end $$;
revoke all on function homeverb.agency_billing_event(text,text,timestamptz) from public, anon, authenticated;
grant execute on function homeverb.agency_billing_event(text,text,timestamptz) to service_role;

-- ---------- admin ----------
create or replace function homeverb.admin_set_agent_billing_control(p_key text, p_value text)
returns void language plpgsql security definer set search_path = homeverb, pg_catalog as
$$
begin
  if not exists (select 1 from homeverb.platform_admins where id = auth.uid()) then raise exception 'not allowed'; end if;
  if p_key not in ('agent_subscriptions_enabled','agent_subscriptions_price_id','agent_subscriptions_tax_rate_id','agent_subscriptions_free_months') then raise exception 'unknown setting'; end if;
  if p_key = 'agent_subscriptions_enabled' and p_value not in ('on','off') then raise exception 'bad value'; end if;
  if p_key = 'agent_subscriptions_free_months' and p_value !~ '^[0-9]{1,2}$' then raise exception 'bad value'; end if;
  if p_key in ('agent_subscriptions_price_id','agent_subscriptions_tax_rate_id') and p_value <> '' and p_value !~ '^(price|txr)_[A-Za-z0-9]{6,64}$' then raise exception 'bad value'; end if;
  insert into homeverb.app_controls(key, value, updated_at) values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;
revoke all on function homeverb.admin_set_agent_billing_control(text,text) from public, anon;
grant execute on function homeverb.admin_set_agent_billing_control(text,text) to authenticated;

create or replace function homeverb.admin_set_billing_flag(p_agent uuid, p_grandfathered boolean, p_manual_grant boolean, p_access_until timestamptz, p_free_from timestamptz, p_note text)
returns void language plpgsql security definer set search_path = homeverb, pg_catalog as
$$
begin
  if not exists (select 1 from homeverb.platform_admins where id = auth.uid()) then raise exception 'not allowed'; end if;
  if not exists (select 1 from homeverb.agents where id = p_agent) then raise exception 'no such agency'; end if;
  insert into homeverb.agency_billing_flags(agent_id, grandfathered, manual_grant, access_until, free_from, note, updated_at)
  values (p_agent, coalesce(p_grandfathered,false), coalesce(p_manual_grant,false), p_access_until, p_free_from, left(p_note,300), now())
  on conflict (agent_id) do update set grandfathered = excluded.grandfathered, manual_grant = excluded.manual_grant,
    access_until = excluded.access_until, free_from = excluded.free_from, note = excluded.note, updated_at = now();
end $$;
revoke all on function homeverb.admin_set_billing_flag(uuid,boolean,boolean,timestamptz,timestamptz,text) from public, anon;
grant execute on function homeverb.admin_set_billing_flag(uuid,boolean,boolean,timestamptz,timestamptz,text) to authenticated;

create or replace function homeverb.admin_agent_billing_overview()
returns jsonb language plpgsql stable security definer set search_path = homeverb, pg_catalog as
$$
declare r jsonb;
begin
  if not exists (select 1 from homeverb.platform_admins where id = auth.uid()) then raise exception 'not allowed'; end if;
  select coalesce(jsonb_agg(x order by x->>'name'), '[]'::jsonb) into r from (
    select jsonb_build_object(
      'agent_id', a.id, 'name', a.name, 'branch_name', a.branch_name, 'created_at', a.created_at,
      'has_login', exists (select 1 from homeverb.agent_users au where au.agent_id = a.id),
      'grandfathered', coalesce(f.grandfathered,false), 'manual_grant', coalesce(f.manual_grant,false), 'access_until', f.access_until, 'free_from', f.free_from, 'note', f.note,
      'status', coalesce(s.status,'none'), 'quantity', s.quantity, 'trial_end', s.trial_end, 'current_period_end', s.current_period_end,
      'mandate_status', s.mandate_status, 'last_event', s.last_event, 'last_event_at', s.last_event_at,
      'free_until', homeverb.agency_free_until(a.id),
      'branches', homeverb.agency_branch_count(a.id),
      'feed_allowed', homeverb.agency_feed_allowed(a.id)
    ) x
    from homeverb.agents a
    join homeverb.agent_users u0 on u0.agent_id = a.id   -- only agencies that have a login (claimed); unclaimed directory rows are separate
    left join homeverb.agency_billing_flags f on f.agent_id = a.id
    left join homeverb.agency_subscriptions s on s.agent_id = a.id
    group by a.id, f.agent_id, s.agent_id
  ) t;
  return jsonb_build_object('switch_on', homeverb.agent_billing_on(),
    'price_id', homeverb.agent_billing_control('agent_subscriptions_price_id',''),
    'tax_rate_id', homeverb.agent_billing_control('agent_subscriptions_tax_rate_id',''),
    'free_months', homeverb.agent_billing_control('agent_subscriptions_free_months','6'),
    'agencies', r);
end $$;
revoke all on function homeverb.admin_agent_billing_overview() from public, anon;
grant execute on function homeverb.admin_agent_billing_overview() to authenticated;
