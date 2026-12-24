export const runtime = 'edge';
import type { Metadata } from 'next';
import { ResetPasswordForm } from '@/components/auth/reset-password-form';
import { AuthShell } from '@/components/pro/auth-shell';

export const metadata: Metadata = { title: 'Choose a new password', robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return (
    <AuthShell audience="general" title="Choose a new password" subtitle="Use at least 8 characters.">
      <ResetPasswordForm />
    </AuthShell>
  );
}
