export const runtime = 'edge';
import type { Metadata } from 'next';
import { OpenHouseSignIn } from '@/components/open-house/open-house-signin';

export const metadata: Metadata = { title: 'Open house sign-in | Homeverb', robots: { index: false, follow: false } };

export default function Page({ params }: { params: { code: string } }) {
  return <OpenHouseSignIn code={params.code.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20)} />;
}
