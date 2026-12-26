export const CONVEYANCER_SERVICES: Record<string, string> = {
  buying: 'Buying', selling: 'Selling', remortgage: 'Remortgage', leasehold: 'Leasehold', new_build: 'New build', transfer_of_equity: 'Transfer of equity',
};
export const REGULATORS: Record<string, { label: string; href: string }> = {
  SRA: { label: 'Solicitors Regulation Authority', href: 'https://www.sra.org.uk/consumers/register/' },
  CLC: { label: 'Council for Licensed Conveyancers', href: 'https://www.clc-uk.org/' },
  other: { label: 'Other regulator', href: '' },
};
export const CONVEYANCER_NOTE = 'Homeverb lists conveyancing firms and does not recommend, rank or vouch for any of them. Being listed is not an endorsement. Check a firm is regulated, and compare quotes, before you instruct anyone.';
export const safeUrl = (u?: string | null) => (u && /^https?:\/\/[^\s"<>]+$/i.test(u.trim()) ? u.trim() : '');
export type Conveyancer = {
  id: string; name: string; slug: string; regulator: string; regulator_number: string | null; address: string | null; town: string | null; postcode: string | null;
  phone: string | null; website: string | null; email_public: string | null; description: string | null; services: string[]; areas: string[]; verified: boolean; verified_at: string | null;
};
