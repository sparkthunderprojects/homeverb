/** What a tenant can report, and the trade each kind of fault usually goes to. The agent can change the trade before posting. */
export const REPAIR_KINDS: [string, string][] = [
  ['Leak or plumbing', 'plumber'], ['Heating or hot water', 'heating'], ['Electrics', 'electrician'], ['Damp or mould', 'damp'],
  ['Doors, locks or windows', 'locksmith'], ['Roof or gutters', 'roofer'], ['Appliance', 'appliance-repair'], ['Pests', 'pest-control'], ['Something else', 'handyman'],
];
export const tradeForKind = (kind: string) => REPAIR_KINDS.find(([k]) => k === kind)?.[1];
