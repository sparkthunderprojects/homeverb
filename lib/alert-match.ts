/** Does a listing match a saved search? Used to tell agents how many buyers are waiting for a home like this.
 *  The alert email sender uses the same rules, so keep the two in step. Radius searches are not widened, so counts are a floor. */
const norm = (v: unknown) => String(v ?? '').toLowerCase();
const compact = (v: unknown) => String(v ?? '').replace(/\s+/g, '').toUpperCase();

export function matchesAlert(p: any, query: string): boolean {
  const q = new URLSearchParams(query);
  const lt = q.get('listing_type');
  if (lt && p.listing_type !== lt) return false;
  const types = (q.get('property_type') || '').split(',').filter(Boolean);
  if (types.length && !types.includes(p.property_type)) return false;
  const min = Number(q.get('min_price')) || 0;
  const max = Number(q.get('max_price')) || 0;
  if (min && (p.price ?? 0) < min) return false;
  if (max && (p.price ?? 0) > max) return false;
  const beds = q.get('bedrooms');
  if (beds && (p.bedrooms ?? 0) < Number(beds)) return false;
  const maxBeds = q.get('max_bedrooms');
  if (maxBeds && (p.bedrooms ?? 0) > Number(maxBeds)) return false;
  const tenure = q.get('tenure');
  if (tenure && p.tenure !== tenure) return false;
  if (q.get('chain_free') === '1' && !p.chain_free) return false;
  if (q.get('new_home') === '1' && !p.new_home) return false;
  const street = (q.get('street') || '').trim().toLowerCase();
  if (street && ![p.address_line_1, p.address_line_2].some((x) => norm(x).includes(street))) return false;
  const oc = compact(q.get('outcode'));
  if (oc && compact(p.postcode).slice(0, -3) !== oc) return false;
  const loc = (q.get('location') || '').trim();
  if (loc) {
    const code = compact(loc);
    const isPostcode = /^[A-Z]{1,2}\d[A-Z\d]?\d?[A-Z]{0,2}$/.test(code);
    const ok = isPostcode
      ? compact(p.postcode).startsWith(code)
      : [p.town, p.county, p.address_line_1, p.address_line_2].some((x) => norm(x).includes(loc.toLowerCase()));
    if (!ok) return false;
  }
  const words = (q.get('keywords') || '').split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
  if (words.length) {
    const text = `${norm(p.title)} ${norm(p.description)} ${norm(Array.isArray(p.features) ? p.features.join(' ') : '')}`;
    if (!words.some((w) => text.includes(w))) return false;
  }
  return true;
}
