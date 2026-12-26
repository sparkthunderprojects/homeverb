/** Merge fields available in reply templates. Filled in when an agent uses a template; nothing is sent automatically. */
export const MERGE_FIELDS = [
  { key: '{first_name}', label: "Buyer's first name" },
  { key: '{address}', label: 'Property address' },
  { key: '{agency}', label: 'Your agency name' },
] as const;

export function fillTemplate(body: string, v: { name: string; address: string; agency: string }) {
  const first = (v.name || '').trim().split(/\s+/)[0] || 'there';
  return body.split('{first_name}').join(first).split('{address}').join(v.address).split('{agency}').join(v.agency);
}
