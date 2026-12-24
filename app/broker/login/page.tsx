'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthShell, authInput, authLabel, authButton, authError, authLink } from '@/components/pro/auth-shell';

export default function BrokerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const executeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/auth/broker-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Invalid email or password.');
      }

      // Automatically transitions to the workspace layout once verified by the server
      router.push('/broker/dashboard');
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected connection error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell
      audience="brokers"
      title="Sign in"
      subtitle="Manage your firm's profile and the leads buyers send you."
      footer={<>
        <p>New to Homeverb? <Link href="/broker/signup" className={authLink}>Register your firm</Link></p>
        <p>Estate agent? <Link href="/dashboard/login" className={authLink}>Sign in here</Link></p>
      </>}
    >
      {errorMessage && <div role="alert" className={authError}>{errorMessage}</div>}
      <form onSubmit={executeLogin} className="space-y-5">
        <div>
          <label htmlFor="email" className={authLabel}>Work email</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@yourfirm.co.uk" className={authInput} />
        </div>
        <div>
          <label htmlFor="password" className={authLabel}>Password</label>
          <input id="password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className={authInput} />
        </div>
        <button type="submit" disabled={isSubmitting} className={authButton}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </AuthShell>
  );
}
