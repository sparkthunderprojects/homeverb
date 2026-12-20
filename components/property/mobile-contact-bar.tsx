import Link from 'next/link';
import { Phone, Mail } from 'lucide-react';

export function MobileContactBar({ phone }: { phone: string | null }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] lg:hidden print:hidden">
      {phone && (
        <a href={`tel:${phone}`} className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-300 py-3 text-sm font-semibold text-slate-800"><Phone className="h-4 w-4" /> Call</a>
      )}
      <Link href="#enquire" className="flex flex-[2] items-center justify-center gap-2 rounded-xl bg-[#124E50] py-3 text-sm font-semibold text-white"><Mail className="h-4 w-4" /> Enquire</Link>
    </div>
  );
}
