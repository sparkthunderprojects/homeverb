/** What is missing from a listing, in the order agents should fix it. */
export function missingFields(p: any, photoCount: number): string[] {
  const m: string[] = [];
  if (!p.floor_area_sqm) m.push('Floor area');
  if (!p.epc_rating) m.push('EPC rating');
  if (!p.tenure) m.push('Tenure');
  if (!p.council_tax_band) m.push('Council tax band');
  if (photoCount < 5) m.push('5+ photos');
  if (String(p.description || '').length < 200) m.push('Fuller description');
  if (p.tenure === 'leasehold') {
    if (p.lease_years == null) m.push('Lease length');
    if (p.ground_rent_pa == null) m.push('Ground rent');
    if (p.service_charge_pa == null) m.push('Service charge');
  }
  return m;
}
export const STAGES = [
  { key: 'new', label: 'New' },
  { key: 'replied', label: 'Replied' },
  { key: 'viewing', label: 'Viewing booked' },
  { key: 'offer', label: 'Offer' },
  { key: 'closed', label: 'Closed' },
] as const;
