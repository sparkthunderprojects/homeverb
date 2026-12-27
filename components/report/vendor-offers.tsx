const POS: Record<string, string> = { first_time: 'First-time buyer', selling: 'Has a home to sell', chain_free: 'Chain free', cash: 'Cash buyer', investor: 'Investor', renting: 'Renting' };
const MORT: Record<string, string> = { aip: 'Mortgage agreed in principle', cash: 'Cash', not_started: 'Mortgage not started', not_needed: 'No mortgage needed' };
const STAT: Record<string, string> = { new: 'Received', passed_on: 'Passed to you', accepted: 'Accepted', rejected: 'Declined', countered: 'Countered', withdrawn: 'Withdrawn' };
type O = { at: string; amount: number; position: string | null; mortgage: string | null; status: string };

export function VendorOffers({ offers }: { offers: O[] }) {
  if (!offers.length) return null;
  return (
    <section className="mt-6 border-t border-slate-300 pt-4">
      <h2 className="text-lg font-semibold text-slate-900">Offers</h2>
      <table className="mt-2 w-full text-left text-sm">
        <thead className="text-xs text-slate-500"><tr><th className="py-1 font-medium">Date</th><th className="py-1 font-medium">Offer</th><th className="py-1 font-medium">Buyer</th><th className="py-1 font-medium">Status</th></tr></thead>
        <tbody>{offers.map((o) => (
          <tr key={o.at + o.amount} className="border-t border-slate-200">
            <td className="py-2">{new Date(o.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
            <td className="py-2 font-semibold">£{Number(o.amount).toLocaleString('en-GB')}</td>
            <td className="py-2 text-slate-700">{[o.position && POS[o.position], o.mortgage && MORT[o.mortgage]].filter(Boolean).join(', ') || '-'}</td>
            <td className="py-2">{STAT[o.status] || o.status}</td>
          </tr>))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">Your agent chooses which offers appear here. Buyers are not named.</p>
    </section>
  );
}
