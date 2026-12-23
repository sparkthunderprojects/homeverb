export const runtime = 'edge';
import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/auth/forgot-password-form';

export const metadata: Metadata = { title: 'Reset your password', robots: { index: false, follow: false } };

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Reset your password</h1>
          <p className="mt-2 text-sm text-slate-600">Enter the email you signed up with and we will send you a link.</p>
        </div>
        <ForgotPasswordForm />
        <p className="mt-6 text-center text-sm text-slate-600">
          <a href="/dashboard/login" className="font-medium text-slate-900 underline underline-offset-4 hover:text-slate-700">Back to sign in</a>
        </p>
      </div>
    </div>
  );
}
