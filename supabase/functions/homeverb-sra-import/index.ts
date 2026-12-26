// Pulls regulated firms from the SRA Data Share API (needs the SRA_API_KEY secret) and loads conveyancing firms into homeverb.conveyancers as "pending".
//   GET ?mode=areas            -> counts of work areas and statuses (nothing is written)
//   GET ?mode=import&match=conveyanc&confirm=yes -> imports one row per firm (head office) whose work areas match
// Nothing goes public until an admin approves it. A cooldown stops repeated runs.
const SRA_URL = 'https://sra-prod-apim.azure-api.net/datashare/api/V1/organisation/GetAll';
const j = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });

Deno.serve(async (req) => {
  const key = Deno.env.get('SRA_API_KEY');
  const base = Deno.env.get('SUPABASE_URL')!;
  const svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  if (!key) return j({ error: 'SRA_API_KEY is not set' }, 400);
  const url = new URL(req.url);
  const mode = url.searchParams.get('mode') || 'areas';
  const rest = (path: string, init: RequestInit = {}) => fetch(`${base}/rest/v1/${path}`, { ...init, headers: { apikey: svc, Authorization: `Bearer ${svc}`, 'Content-Type': 'application/json', 'Content-Profile': 'homeverb', 'Accept-Profile': 'homeverb', ...(init.headers || {}) } });

  const last = await (await rest(`conveyancer_import_log?select=created_at&mode=eq.${mode}&order=created_at.desc&limit=1`)).json().catch(() => []);
  if (last?.[0] && Date.now() - new Date(last[0].created_at).getTime() < (mode === 'import' ? 60 : 2) * 60_000) return j({ error: 'Please wait before running this again.' }, 429);
  await rest('conveyancer_import_log', { method: 'POST', body: JSON.stringify({ mode, note: 'started' }) });

  const res = await fetch(SRA_URL, { headers: { 'Ocp-Apim-Subscription-Key': key } });
  if (!res.ok) return j({ error: `SRA returned ${res.status}`, body: (await res.text()).slice(0, 300) }, 502);
  const data = await res.json();
  const orgs: any[] = data.Organisations || [];

  if (mode === 'areas') {
    const areas: Record<string, number> = {}, status: Record<string, number> = {}, types: Record<string, number> = {}, regs: Record<string, number> = {};
    for (const o of orgs) {
      status[o.AuthorisationStatus] = (status[o.AuthorisationStatus] || 0) + 1;
      types[o.OrganisationType] = (types[o.OrganisationType] || 0) + 1;
      regs[o.Regulator] = (regs[o.Regulator] || 0) + 1;
      for (const a of o.WorkArea || []) areas[a] = (areas[a] || 0) + 1;
    }
    const top = (m: Record<string, number>, n = 60) => Object.fromEntries(Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, n));
    return j({ count: data.Count, received: orgs.length, status: top(status), organisationType: top(types), regulator: top(regs), workAreas: top(areas), sampleKeys: orgs[0] ? Object.keys(orgs[0]) : [] });
  }

  if (mode === 'import') {
    if (url.searchParams.get('confirm') !== 'yes') return j({ error: 'Add confirm=yes' }, 400);
    const rx = new RegExp(url.searchParams.get('match') || 'conveyanc', 'i');
    const okStatus = new RegExp(url.searchParams.get('status') || '^(authorised|approved|active|recognised)', 'i');
    const rows: any[] = [];
    for (const o of orgs) {
      if (!okStatus.test(o.AuthorisationStatus || '')) continue;
      if (!(o.WorkArea || []).some((a: string) => rx.test(a))) continue;
      const offices: any[] = o.Offices || [];
      const ho = offices.find((x) => /^(ho|head)/i.test(x.OfficeType || '')) || offices[0];
      if (!ho || !o.PracticeName) continue;
      rows.push({
        sra_number: o.SraNumber, name: o.PracticeName, address: [ho.Address1, ho.Address2, ho.Address3].filter(Boolean).join(', '), town: ho.Town || ho.Address4 || '', postcode: ho.Postcode || '',
        phone: ho.PhoneNumber || '', website: (ho.Website || (o.Websites || [])[0] || '').trim(), email_public: ho.Email || '', work_areas: o.WorkArea || [],
      });
    }
    let inserted = 0, updated = 0;
    for (let i = 0; i < rows.length; i += 200) {
      const r = await rest('rpc/conveyancer_import_batch', { method: 'POST', body: JSON.stringify({ p_rows: rows.slice(i, i + 200) }) });
      if (!r.ok) return j({ error: 'import failed', at: i, body: (await r.text()).slice(0, 300), inserted, updated }, 500);
      const b = await r.json(); inserted += b.inserted; updated += b.updated;
    }
    await rest('conveyancer_import_log', { method: 'POST', body: JSON.stringify({ mode, note: `matched ${rows.length}, inserted ${inserted}, updated ${updated}` }) });
    return j({ matched: rows.length, inserted, updated });
  }
  return j({ error: 'Unknown mode' }, 400);
});
