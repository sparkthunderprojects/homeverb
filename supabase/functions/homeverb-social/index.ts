// Homeverb social posting: connect accounts (Facebook, Instagram, X, Pinterest), publish scheduled posts, pull results back.
// Actions (?a=): connect (signed-in agent), callback (the network sends people back here), run (cron token, or a signed-in agent for their own due posts), metrics (cron token).
// Network app keys live in homeverb.social_apps (pasted by an admin); account tokens live in homeverb.social_tokens. Nothing here is readable from a browser.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const AGENTS = 'https://agents.homeverb.co.uk';
const FB = 'https://graph.facebook.com/v21.0';
const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function hmac(key: string, msg: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64u(await crypto.subtle.sign('HMAC', k, enc.encode(msg)));
}
const same = (a: string, b: string) => a.length === b.length && [...a].every((c, i) => c === b[i]);

type Db = ReturnType<typeof createClient>;
const redirectUri = () => `${Deno.env.get('SUPABASE_URL')}/functions/v1/homeverb-social?a=callback`;
const back = (q: string) => new Response(null, { status: 302, headers: { Location: `${AGENTS}/dashboard/social?${q}` } });
const J = (o: unknown, status = 200) => Response.json(o, { status });

async function appKeys(sb: Db, p: 'meta' | 'x' | 'pinterest') {
  const { data } = await sb.from('social_apps').select('client_id, client_secret').eq('platform', p).maybeSingle();
  return data && (data as any).client_id && (data as any).client_secret ? (data as any) as { client_id: string; client_secret: string } : null;
}
async function ctl(sb: Db) {
  const { data } = await sb.from('app_controls').select('key, value').in('key', ['social_token', 'social_state_key']);
  return Object.fromEntries((data || []).map((r: any) => [r.key, r.value])) as Record<string, string>;
}
async function userOf(sb: Db, req: Request) {
  const bearer = (req.headers.get('authorization') || '').replace(/^Bearer /i, '');
  if (!bearer) return null;
  const { data: u } = await sb.auth.getUser(bearer);
  if (!u?.user) return null;
  const { data: au } = await sb.from('agent_users').select('agent_id').eq('id', u.user.id).maybeSingle();
  return au ? { id: u.user.id, agent: (au as any).agent_id as string } : null;
}
const json = async (r: Response) => { try { return await r.json(); } catch { return {}; } };
const basic = (id: string, secret: string) => 'Basic ' + btoa(`${id}:${secret}`);

// ---------- connect ----------
async function connect(sb: Db, req: Request, c: Record<string, string>) {
  const u = await userOf(sb, req);
  if (!u) return J({ error: 'Sign in as an agent first.' }, 401);
  const platform = new URL(req.url).searchParams.get('platform') as 'meta' | 'x' | 'pinterest';
  if (!['meta', 'x', 'pinterest'].includes(platform)) return J({ error: 'Unknown network.' }, 400);
  const keys = await appKeys(sb, platform);
  if (!keys) return J({ error: 'This network is not switched on yet. Ask the Homeverb team.' }, 400);
  const payload = b64u(enc.encode(JSON.stringify({ a: u.agent, u: u.id, p: platform, n: crypto.randomUUID(), e: Date.now() + 15 * 60000 })));
  const state = `${payload}.${await hmac(c.social_state_key, payload)}`;
  let url: string;
  if (platform === 'meta') {
    url = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${keys.client_id}&redirect_uri=${encodeURIComponent(redirectUri())}&state=${state}&scope=${encodeURIComponent('pages_show_list,pages_manage_posts,pages_read_engagement,instagram_basic,instagram_content_publish,instagram_manage_insights,business_management')}`;
  } else if (platform === 'x') {
    const challenge = await hmac(c.social_state_key, 'v' + payload); // verifier derived from state, so nothing needs storing
    const ch = b64u(await crypto.subtle.digest('SHA-256', enc.encode(challenge)));
    url = `https://x.com/i/oauth2/authorize?response_type=code&client_id=${keys.client_id}&redirect_uri=${encodeURIComponent(redirectUri())}&scope=${encodeURIComponent('tweet.read tweet.write users.read offline.access')}&state=${state}&code_challenge=${ch}&code_challenge_method=S256`;
  } else {
    url = `https://www.pinterest.com/oauth/?response_type=code&client_id=${keys.client_id}&redirect_uri=${encodeURIComponent(redirectUri())}&scope=${encodeURIComponent('boards:read,pins:read,pins:write,user_accounts:read')}&state=${state}`;
  }
  return J({ url });
}

async function saveAccount(sb: Db, agent: string, user: string, platform: string, ext: string, name: string, tok: { access_token: string; refresh_token?: string | null; expires_at?: string | null; extra?: unknown }) {
  const { data: acc, error } = await sb.from('social_accounts').upsert({ agent_id: agent, platform, external_id: ext, name, status: 'active', connected_by: user }, { onConflict: 'agent_id,platform,external_id' }).select('id').single();
  if (error || !acc) throw new Error(error?.message || 'could not save account');
  await sb.from('social_tokens').upsert({ account_id: (acc as any).id, access_token: tok.access_token, refresh_token: tok.refresh_token ?? null, expires_at: tok.expires_at ?? null, extra: tok.extra ?? {} }, { onConflict: 'account_id' });
}

async function callback(sb: Db, req: Request, c: Record<string, string>) {
  const q = new URL(req.url).searchParams;
  const code = q.get('code'), state = q.get('state') || '';
  if (q.get('error') || !code) return back('error=' + encodeURIComponent(q.get('error_description') || 'The connection was cancelled.'));
  const [payload, sig] = state.split('.');
  if (!payload || !sig || !same(sig, await hmac(c.social_state_key, payload))) return back('error=' + encodeURIComponent('That link expired. Try again.'));
  let st: { a: string; u: string; p: 'meta' | 'x' | 'pinterest'; e: number };
  try { st = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (ch) => ch.charCodeAt(0)))); } catch { return back('error=bad'); }
  if (st.e < Date.now()) return back('error=' + encodeURIComponent('That link expired. Try again.'));
  const keys = await appKeys(sb, st.p);
  if (!keys) return back('error=' + encodeURIComponent('Not switched on.'));
  try {
    let added = 0;
    if (st.p === 'meta') {
      const t = await json(await fetch(`${FB}/oauth/access_token?client_id=${keys.client_id}&client_secret=${keys.client_secret}&redirect_uri=${encodeURIComponent(redirectUri())}&code=${code}`));
      if (!t.access_token) throw new Error(t.error?.message || 'Facebook did not accept the sign-in.');
      const ll = await json(await fetch(`${FB}/oauth/access_token?grant_type=fb_exchange_token&client_id=${keys.client_id}&client_secret=${keys.client_secret}&fb_exchange_token=${t.access_token}`));
      const user = ll.access_token || t.access_token;
      const pages = await json(await fetch(`${FB}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&limit=50&access_token=${user}`));
      for (const p of pages.data || []) {
        await saveAccount(sb, st.a, st.u, 'facebook', p.id, p.name, { access_token: p.access_token }); added++;
        if (p.instagram_business_account?.id) { await saveAccount(sb, st.a, st.u, 'instagram', p.instagram_business_account.id, '@' + (p.instagram_business_account.username || p.name), { access_token: p.access_token }); added++; }
      }
      if (!added) throw new Error('No Facebook Pages were found. Pick the Pages you want to share when Facebook asks.');
    } else if (st.p === 'x') {
      const verifier = await hmac(c.social_state_key, 'v' + payload);
      const t = await json(await fetch('https://api.x.com/2/oauth2/token', { method: 'POST', headers: { Authorization: basic(keys.client_id, keys.client_secret), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, grant_type: 'authorization_code', redirect_uri: redirectUri(), code_verifier: verifier }) }));
      if (!t.access_token) throw new Error(t.error_description || 'X did not accept the sign-in.');
      const me = await json(await fetch('https://api.x.com/2/users/me', { headers: { Authorization: `Bearer ${t.access_token}` } }));
      await saveAccount(sb, st.a, st.u, 'x', me.data?.id || 'me', '@' + (me.data?.username || 'x'), { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: new Date(Date.now() + (t.expires_in || 7200) * 1000).toISOString() }); added++;
    } else {
      const t = await json(await fetch('https://api.pinterest.com/v5/oauth/token', { method: 'POST', headers: { Authorization: basic(keys.client_id, keys.client_secret), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri() }) }));
      if (!t.access_token) throw new Error(t.message || 'Pinterest did not accept the sign-in.');
      const h = { Authorization: `Bearer ${t.access_token}` };
      const me = await json(await fetch('https://api.pinterest.com/v5/user_account', { headers: h }));
      const boards = await json(await fetch('https://api.pinterest.com/v5/boards?page_size=50', { headers: h }));
      const board = (boards.items || [])[0];
      if (!board) throw new Error('Create a board on Pinterest first, then connect again.');
      await saveAccount(sb, st.a, st.u, 'pinterest', me.username || 'me', '@' + (me.username || 'pinterest') + ' / ' + board.name, { access_token: t.access_token, refresh_token: t.refresh_token, expires_at: new Date(Date.now() + (t.expires_in || 2592000) * 1000).toISOString(), extra: { board_id: board.id } }); added++;
    }
    return back('connected=' + added);
  } catch (e) { return back('error=' + encodeURIComponent(e instanceof Error ? e.message : 'Could not connect.')); }
}

// ---------- tokens ----------
async function tokenFor(sb: Db, acc: any): Promise<{ token: string; extra: any }> {
  const { data: t } = await sb.from('social_tokens').select('*').eq('account_id', acc.id).maybeSingle();
  if (!t) throw new Error('No saved login. Reconnect this account.');
  const tok = t as any;
  if (acc.platform === 'facebook' || acc.platform === 'instagram') return { token: tok.access_token, extra: tok.extra };
  if (tok.expires_at && new Date(tok.expires_at).getTime() - Date.now() > 120000) return { token: tok.access_token, extra: tok.extra };
  const keys = await appKeys(sb, acc.platform);
  if (!keys || !tok.refresh_token) throw new Error('Login expired. Reconnect this account.');
  const url = acc.platform === 'x' ? 'https://api.x.com/2/oauth2/token' : 'https://api.pinterest.com/v5/oauth/token';
  const r = await json(await fetch(url, { method: 'POST', headers: { Authorization: basic(keys.client_id, keys.client_secret), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: tok.refresh_token }) }));
  if (!r.access_token) { await sb.from('social_accounts').update({ status: 'needs_reconnect' }).eq('id', acc.id); throw new Error('Login expired. Reconnect this account.'); }
  await sb.from('social_tokens').update({ access_token: r.access_token, refresh_token: r.refresh_token || tok.refresh_token, expires_at: new Date(Date.now() + (r.expires_in || 7200) * 1000).toISOString() }).eq('account_id', acc.id);
  return { token: r.access_token, extra: tok.extra };
}

// ---------- publish ----------
async function publish(acc: any, post: any, token: string, extra: any): Promise<{ id: string; url: string }> {
  if (acc.platform === 'facebook') {
    const body = new URLSearchParams({ access_token: token });
    let path = 'feed';
    if (post.image_url) { path = 'photos'; body.set('url', post.image_url); body.set('caption', post.text); } else { body.set('message', post.text); }
    const r = await json(await fetch(`${FB}/${acc.external_id}/${path}`, { method: 'POST', body }));
    if (r.error) throw new Error(r.error.message);
    const id = r.post_id || r.id;
    return { id, url: `https://www.facebook.com/${id}` };
  }
  if (acc.platform === 'instagram') {
    if (!post.image_url) throw new Error('Instagram needs a photo. Add one to the post.');
    const m = await json(await fetch(`${FB}/${acc.external_id}/media`, { method: 'POST', body: new URLSearchParams({ image_url: post.image_url, caption: post.text, access_token: token }) }));
    if (m.error) throw new Error(m.error.message);
    const p = await json(await fetch(`${FB}/${acc.external_id}/media_publish`, { method: 'POST', body: new URLSearchParams({ creation_id: m.id, access_token: token }) }));
    if (p.error) throw new Error(p.error.message);
    const pl = await json(await fetch(`${FB}/${p.id}?fields=permalink&access_token=${token}`));
    return { id: p.id, url: pl.permalink || '' };
  }
  if (acc.platform === 'x') {
    const r = await json(await fetch('https://api.x.com/2/tweets', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: post.text.slice(0, 280) }) }));
    if (!r.data?.id) throw new Error(r.detail || r.title || 'X refused the post.');
    return { id: r.data.id, url: `https://x.com/i/status/${r.data.id}` };
  }
  if (!post.image_url) throw new Error('Pinterest needs a photo. Add one to the post.');
  const r = await json(await fetch('https://api.pinterest.com/v5/pins', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ board_id: extra.board_id, title: post.text.split('\n')[0].slice(0, 100), description: post.text.slice(0, 800), link: post.link_url || undefined, media_source: { source_type: 'image_url', url: post.image_url } }) }));
  if (!r.id) throw new Error(r.message || 'Pinterest refused the pin.');
  return { id: r.id, url: `https://www.pinterest.com/pin/${r.id}/` };
}

async function runDue(sb: Db, agent: string | null) {
  let q = sb.from('social_posts').select('*, social_accounts(*)').eq('status', 'scheduled').lte('scheduled_for', new Date().toISOString()).order('scheduled_for').limit(20);
  if (agent) q = q.eq('agent_id', agent);
  const { data } = await q;
  let posted = 0, failed = 0;
  for (const p of (data || []) as any[]) {
    const { data: claim } = await sb.from('social_posts').update({ status: 'posting' }).eq('id', p.id).eq('status', 'scheduled').select('id');
    if (!claim?.length) continue;
    try {
      const acc = p.social_accounts;
      if (!acc || acc.status !== 'active') throw new Error('This account needs to be reconnected.');
      const { token, extra } = await tokenFor(sb, acc);
      const r = await publish(acc, p, token, extra);
      await sb.from('social_posts').update({ status: 'posted', external_id: r.id, external_url: r.url, posted_at: new Date().toISOString(), error: null }).eq('id', p.id);
      posted++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Failed';
      if (/token|expired|login|reconnect|OAuth/i.test(msg)) await sb.from('social_accounts').update({ status: 'needs_reconnect' }).eq('id', p.account_id);
      await sb.from('social_posts').update({ status: 'failed', error: msg.slice(0, 400) }).eq('id', p.id);
      failed++;
    }
  }
  return { posted, failed };
}

// ---------- results ----------
const n = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0);
async function readMetrics(acc: any, post: any, token: string) {
  const id = post.external_id;
  if (acc.platform === 'facebook') {
    const r = await json(await fetch(`${FB}/${id}?fields=reactions.summary(true),comments.summary(true),shares&access_token=${token}`));
    const i = await json(await fetch(`${FB}/${id}/insights?metric=post_impressions_unique&access_token=${token}`));
    return { reach: n(i.data?.[0]?.values?.[0]?.value), likes: n(r.reactions?.summary?.total_count), comments: n(r.comments?.summary?.total_count), shares: n(r.shares?.count), clicks: 0 };
  }
  if (acc.platform === 'instagram') {
    const i = await json(await fetch(`${FB}/${id}/insights?metric=reach,likes,comments,shares&access_token=${token}`));
    const get = (k: string) => n((i.data || []).find((d: any) => d.name === k)?.values?.[0]?.value);
    return { reach: get('reach'), likes: get('likes'), comments: get('comments'), shares: get('shares'), clicks: 0 };
  }
  if (acc.platform === 'x') {
    const r = await json(await fetch(`https://api.x.com/2/tweets/${id}?tweet.fields=public_metrics`, { headers: { Authorization: `Bearer ${token}` } }));
    const m = r.data?.public_metrics || {};
    return { reach: n(m.impression_count), likes: n(m.like_count), comments: n(m.reply_count), shares: n(m.retweet_count) + n(m.quote_count), clicks: 0 };
  }
  const end = new Date().toISOString().slice(0, 10), start = new Date(Date.now() - 85 * 86400000).toISOString().slice(0, 10);
  const r = await json(await fetch(`https://api.pinterest.com/v5/pins/${id}/analytics?start_date=${start}&end_date=${end}&metric_types=IMPRESSION,SAVE,OUTBOUND_CLICK`, { headers: { Authorization: `Bearer ${token}` } }));
  const t = r.all?.summary_metrics || {};
  return { reach: n(t.IMPRESSION), likes: n(t.SAVE), comments: 0, shares: 0, clicks: n(t.OUTBOUND_CLICK) };
}

async function refreshMetrics(sb: Db) {
  const since = new Date(Date.now() - 30 * 86400000).toISOString(), stale = new Date(Date.now() - 6 * 3600000).toISOString();
  const { data } = await sb.from('social_posts').select('*, social_accounts(*)').eq('status', 'posted').gte('posted_at', since).or(`metrics_at.is.null,metrics_at.lt.${stale}`).limit(25);
  let updated = 0;
  for (const p of (data || []) as any[]) {
    try {
      const acc = p.social_accounts; if (!acc || acc.status !== 'active') continue;
      const { token } = await tokenFor(sb, acc);
      const m = await readMetrics(acc, p, token);
      await sb.from('social_posts').update({ metrics: m, metrics_at: new Date().toISOString() }).eq('id', p.id);
      updated++;
    } catch { await sb.from('social_posts').update({ metrics_at: new Date().toISOString() }).eq('id', p.id); }
  }
  return { updated };
}

Deno.serve(async (req) => {
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { db: { schema: 'homeverb' } });
  const a = new URL(req.url).searchParams.get('a') || '';
  const c = await ctl(sb);
  if (!c.social_state_key) return J({ error: 'not set up' }, 500);
  if (a === 'callback') return callback(sb, req, c);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type, x-social-token, apikey' } });
  const cors = (r: Response) => { r.headers.set('Access-Control-Allow-Origin', '*'); return r; };
  if (a === 'connect') return cors(await connect(sb, req, c));
  const cron = !!c.social_token && req.headers.get('x-social-token') === c.social_token;
  if (a === 'run') {
    if (cron) return cors(J({ ...(await runDue(sb, null)), ...(await refreshMetrics(sb)) }));
    const u = await userOf(sb, req);
    if (!u) return cors(J({ error: 'not allowed' }, 401));
    return cors(J(await runDue(sb, u.agent)));
  }
  return J({ error: 'unknown' }, 404);
});
