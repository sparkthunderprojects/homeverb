export const runtime = 'edge';
import { Bricolage_Grotesque } from 'next/font/google';
import { AgentScope } from '@/components/agents/agent-theme';
import { SupportChat } from '@/components/support/support-chat';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-ag-display', axes: ['opsz'] });

export default function Layout({ children }: { children: React.ReactNode }) {
  return <div className={display.variable}><AgentScope>{children}<SupportChat audience="agents" /></AgentScope></div>;
}
