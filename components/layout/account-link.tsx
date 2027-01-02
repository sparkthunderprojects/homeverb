'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { User } from 'lucide-react';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { openSignIn } from '@/lib/signin-panel';

/** "Sign in" or "Account", decided from the local session so it costs no extra request. */
export function AccountLink({ className = '' }: { className?: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    createSupabaseBrowserClient().auth.getSession().then(({ data }) => setSignedIn(!!data.session), () => setSignedIn(false));
  }, []);
  if (signedIn === null) return <span className={`${className} invisible`} aria-hidden>Sign in</span>;
  return signedIn
    ? <span className="inline-flex items-center gap-4"><Link href="/my-move" className={className}>My move</Link><Link href="/account" className={`${className} inline-flex items-center gap-1`}><User className="h-4 w-4" /> Account</Link></span>
    : <Link href="/login?redirect=/account" className={className} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); openSignIn(); }}>Sign in</Link>;
}
