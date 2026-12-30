export const runtime = 'edge';
import type { Metadata } from 'next';
import { ProNav } from '@/components/pro/pro-nav';
import { PublicFooter } from '@/components/layout/public-footer';
import { AgentGuide } from '@/components/pro/agent-guide';
import { SITE_URL } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Everything Homeverb 360 does for estate agents | Homeverb',
  description: 'Live chat, calendar, enquiries, offers, sales progression and more: every page in the Homeverb 360 agent workspace, and what it does not do.',
  alternates: { canonical: `${SITE_URL}/360/agents/guide` },
};

export default function Page() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <ProNav />
      <AgentGuide />
      <PublicFooter />
    </div>
  );
}
