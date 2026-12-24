export const CASE_STAGES: [string, string][] = [['fact_find', 'Fact-find'], ['documents', 'Documents in'], ['submitted', 'Submitted'], ['offer', 'Offer issued'], ['completed', 'Completed']];
export const REFERRAL_STAGES: [string, string][] = [['referred', 'Referred'], ['contacted', 'Contacted'], ['fact_find', 'Fact-find'], ['submitted', 'Submitted'], ['offer', 'Offer'], ['completed', 'Completed']];
export const WAITING: [string, string][] = [['none', 'Not waiting'], ['client', 'Waiting on the client'], ['lender', 'Waiting on the lender'], ['solicitor', 'Waiting on the solicitor']];
export const DOCS: [string, string][] = [['doc_id', 'ID'], ['doc_payslips', 'Payslips'], ['doc_statements', 'Statements'], ['doc_deposit', 'Deposit proof']];
export const KINDS: [string, string][] = [['call', 'Phone call'], ['video', 'Video call'], ['meeting', 'Meeting'], ['review', 'Review'], ['other', 'Other']];

/** Case stage to what the referring agent sees. They only ever see the stage. */
export const caseToReferral = (s: string) => ({ fact_find: 'fact_find', documents: 'fact_find', submitted: 'submitted', offer: 'offer', completed: 'completed', lost: 'closed' } as Record<string, string>)[s] || 'fact_find';

export const isListed = (b: { status: string; listing_status?: string | null }) => b.status === 'approved' && ['active', 'comped', 'past_due'].includes(b.listing_status || '');
export const daysSince = (iso: string | null | undefined) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : 0);
export const daysUntil = (d: string) => Math.ceil((new Date(d + 'T00:00:00').getTime() - Date.now()) / 86400000);
export const gbp = (n: number | null | undefined) => (n ? `£${n.toLocaleString('en-GB')}` : '');
export const fmtDate = (d: string) => new Date(d.length === 10 ? d + 'T00:00:00' : d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
