export const runtime = 'edge';
import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';
import { AuthShell, authLink } from '@/components/pro/auth-shell';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      audience="general"
      title="Reset your password"
      subtitle="Enter the email you signed up with and we will send you a link."
      footer={<p>Remembered it? <a href="/login" className={authLink}>Sign in</a>, or sign in as an <a href="/dashboard/login" className={authLink}>estate agent</a> or <a href="/broker/login" className={authLink}>mortgage broker</a>.</p>}
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
