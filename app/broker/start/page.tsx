export const runtime = 'edge';
import Link from 'next/link';
import { requireBroker } from '@/lib/broker';
import { BrokerNav } from '@/components/broker/broker-nav';
import { ListingRequest } from '@/components/broker/listing-request';
import { fcaRegisterUrl } from '@/lib/broker-constants';
import { fmtDate, isListed } from '@/lib/broker-ws';

export const metadata = { title: 'Getting set up', robots: { index: false } };

export default async function StartPage() {
  const { user, firm } = await requireBroker();
  const verified = firm.status === 'approved';
  const listed = isListed(firm);
  const step = (done: boolean, title: string, body: React.ReactNode) => (
    <li className="flex gap-4 border-t border-slate-200 py-4 first:border-0">
      <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-[3px] text-xs font-bold ${done ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-700'}`} aria-hidden>{done ? '✓' : '•'}</span>
      <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{title}<span className="sr-only">{done ? ' (done)' : ' (not done yet)'}</span></p><div className="mt-0.5 text-sm text-slate-600">{body}</div></div>
    </li>
  );
  return (
    <div className="min-h-screen bg-slate-50">
      <BrokerNav userEmail={user.email || ''} />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <h1 className="ag-display text-4xl font-semibold text-slate-900">Getting set up</h1>
        <p className="mb-6 mt-1 text-sm text-slate-500">Free to register. You appear in search results once you are verified and subscribed.</p>
        <section className="max-w-3xl rounded-xl border border-slate-200 bg-white px-5 py-2" aria-label="Your steps">
          <ol>
            {step(true, 'Create your account', 'Done.')}
            {step(!!firm.frn, 'Add your firm and FCA number', firm.frn ? <>{firm.name}, FRN {firm.frn}. <Link href="/broker/profile" className="font-semibold text-[#124E50] underline">Edit firm profile</Link></> : <Link href="/broker/profile" className="font-semibold text-[#124E50] underline">Add your FCA number</Link>)}
            {step(verified, 'Verified by Homeverb', verified
              ? <>Checked against the FCA Register{firm.fca_checked_at ? ` on ${fmtDate(firm.fca_checked_at)}` : ''}. We check again every three months{firm.fca_recheck_due ? `, next by ${fmtDate(firm.fca_recheck_due)}` : ''}.</>
              : firm.status === 'rejected' ? <>We could not verify this firm{firm.fca_check_note ? `: ${firm.fca_check_note}` : ''}. Check your FCA number on the <a className="font-semibold text-[#124E50] underline" href={fcaRegisterUrl(firm.frn)} target="_blank" rel="noopener noreferrer">FCA Register</a> and update your firm profile.</>
              : firm.status === 'suspended' ? 'This firm is suspended. Please contact us.'
              : 'We check your firm name, that it is authorised and that it has mortgage permissions. This is done by hand, so allow a working day or two.')}
            {step(listed, 'Subscribe to appear in results', listed
              ? <>You are listed in broker search and in agent referral lists{firm.listing_status === 'comped' ? ' (listing provided by Homeverb)' : ''}.</>
              : <>Until you subscribe you can use the whole workspace and receive leads sent to you directly, but you are not shown in search or in agents&apos; referral lists. Paid plans are not open yet.{verified && <ListingRequest brokerId={firm.id} requested={!!firm.listing_requested_at} />}</>)}
          </ol>
        </section>
        <section className="mt-5 max-w-3xl rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          <h2 className="font-semibold text-slate-900">If a check fails</h2>
          <p className="mt-1">If the FCA Register shows the firm as not authorised, or its permissions do not cover mortgage advice, the account stays unlisted and we email you the reason. If a firm&apos;s status changes later we hide it until it is cleared.</p>
        </section>
      </main>
    </div>
  );
}
