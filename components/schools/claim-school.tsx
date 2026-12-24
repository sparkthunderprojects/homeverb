'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { FormNotice } from '@/components/ui/form-notice';

export function ClaimSchool({ schoolId, email }: { schoolId: string; email: string }) {
  const router = useRouter();
  const [note, setNote] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    const { error } = await createSupabaseBrowserClient().rpc('claim_school', { p_school_id: schoolId, p_note: note || null });
    setBusy(false);
    if (error) return setError(error.message);
    router.refresh();
  };

  return (
    <form onSubmit={submit} className="mt-4 space-y-4 border border-slate-200 bg-white p-5">
      <p className="text-sm text-slate-700">
        You are signed in as <b>{email}</b>. We review every request by hand. Check this page later to see the result. An address on the school&apos;s own website domain is checked fastest.
      </p>
      <label className="block text-sm font-medium text-slate-800">
        Your role at the school (optional)
        <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="For example: school business manager" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600" />
      </label>
      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" required />
        <span>I work for this school and am allowed to manage its page. I accept the school terms below.</span>
      </label>
      {error && <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      <button disabled={busy || !agree} className="rounded-lg bg-[#124E50] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Sending…' : 'Request to manage this page'}</button>
      <FormNotice kind="school" />
    </form>
  );
}
