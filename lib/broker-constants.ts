export const LEAD_STAGES = [
  { key: 'new', label: 'New' },
  { key: 'contacted', label: 'Contacted' },
  { key: 'fact_find', label: 'Fact find' },
  { key: 'dip', label: 'Decision in principle' },
  { key: 'application', label: 'Application' },
  { key: 'offered', label: 'Offer issued' },
  { key: 'completed', label: 'Completed' },
  { key: 'lost', label: 'Lost' },
] as const;

export const PURPOSES: Record<string, string> = { first_time: 'First-time buyer', moving: 'Moving home', remortgage: 'Remortgage', buy_to_let: 'Buy to let', other: 'Other' };
export const RISK_WARNING = 'Your home may be repossessed if you do not keep up repayments on a mortgage or other loan secured on it.';
export const fcaRegisterUrl = (frn: string) => `https://register.fca.org.uk/s/search?q=${encodeURIComponent(frn)}&type=Companies`;
