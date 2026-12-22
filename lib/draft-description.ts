/** A plain, factual first draft built only from the details the agent has entered. It invents nothing. */
export function draftDescription(f: Record<string, any>, isRent: boolean): string {
  const beds = Number(f.bedrooms) || 0;
  const type = String(f.property_type || 'property').replace('-', ' ');
  const where = [f.town, f.postcode ? String(f.postcode).split(' ')[0] : ''].filter(Boolean).join(' ');
  const parts: string[] = [];
  parts.push(`${beds ? `A ${beds} bedroom ` : 'A '}${type}${where ? ` in ${where}` : ''}${isRent ? ', available to rent' : ''}.`);
  const rooms: string[] = [];
  if (Number(f.reception_rooms)) rooms.push(`${f.reception_rooms} reception room${Number(f.reception_rooms) === 1 ? '' : 's'}`);
  if (beds) rooms.push(`${beds} bedroom${beds === 1 ? '' : 's'}`);
  if (Number(f.bathrooms)) rooms.push(`${f.bathrooms} bathroom${Number(f.bathrooms) === 1 ? '' : 's'}`);
  if (rooms.length) parts.push(`The accommodation includes ${rooms.length > 1 ? rooms.slice(0, -1).join(', ') + ' and ' + rooms[rooms.length - 1] : rooms[0]}.`);
  if (Number(f.floor_area_sqm)) parts.push(`The home measures about ${f.floor_area_sqm} square metres (${Math.round(Number(f.floor_area_sqm) * 10.764)} sq ft).`);
  const feats = String(f.features || '').split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 8);
  if (feats.length) parts.push(`Features include ${feats.map((x) => x.charAt(0).toLowerCase() + x.slice(1)).join(', ')}.`);
  const facts: string[] = [];
  if (f.tenure) facts.push(`${f.tenure}${f.tenure === 'leasehold' && f.lease_years ? ` with ${f.lease_years} years remaining` : ''}`);
  if (f.epc_rating) facts.push(`EPC rating ${String(f.epc_rating).toUpperCase()}`);
  if (f.council_tax_band) facts.push(`council tax band ${String(f.council_tax_band).toUpperCase()}`);
  if (f.chain_free && !isRent) facts.push('no onward chain');
  if (facts.length) parts.push(`Good to know: ${facts.join(', ')}.`);
  parts.push('Contact us to arrange a viewing.');
  return parts.join(' ');
}
