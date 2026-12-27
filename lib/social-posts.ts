export const NETWORKS = ['facebook', 'instagram', 'x', 'pinterest'] as const;
export type Network = (typeof NETWORKS)[number];
export const NETWORK_INFO: Record<Network, { label: string; limit: number; needsPhoto: boolean; app: 'meta' | 'x' | 'pinterest' }> = {
  facebook: { label: 'Facebook', limit: 5000, needsPhoto: false, app: 'meta' },
  instagram: { label: 'Instagram', limit: 2200, needsPhoto: true, app: 'meta' },
  x: { label: 'X', limit: 280, needsPhoto: false, app: 'x' },
  pinterest: { label: 'Pinterest', limit: 800, needsPhoto: true, app: 'pinterest' },
};
export type PostMetrics = { reach?: number; likes?: number; comments?: number; shares?: number; clicks?: number };

/** The home's public link, tagged so visits show where they came from. */
export function trackedLink(propertyId: string, network: Network) {
  return `https://homeverb.co.uk/properties/${propertyId}?utm_source=${network}&utm_medium=social&utm_campaign=agent_post`;
}

export type Brief = { id: string; address: string; price: string; beds: number | null; type: string | null; forRent: boolean; summary: string; agency: string };

/** A plain first draft the agent edits. No AI, no claims beyond the listing's own details. */
export function draftCaption(b: Brief, n: Network): string {
  const link = trackedLink(b.id, n);
  const head = `${b.forRent ? 'To let' : 'For sale'}: ${[b.beds ? `${b.beds} bed` : '', b.type || 'home'].filter(Boolean).join(' ')} in ${b.address}`;
  const priceLine = `${b.price}${b.forRent ? '' : ''}`;
  const body = b.summary ? b.summary.replace(/\s+/g, ' ').trim().slice(0, n === 'x' ? 80 : 280) : '';
  let t: string;
  if (n === 'x') t = `${head}. ${priceLine}\n${link}`;
  else if (n === 'instagram') t = `${head}\n${priceLine}\n\n${body}\n\nFull details and photos: link in our bio, or search the address on Homeverb.\n${b.agency}`;
  else if (n === 'pinterest') t = `${head}\n${priceLine}\n${body}`;
  else t = `${head}\n${priceLine}\n\n${body}\n\nFull details and photos: ${link}\n${b.agency}`;
  const max = NETWORK_INFO[n].limit;
  return t.length <= max ? t : t.slice(0, max - 1).trimEnd() + '…';
}
