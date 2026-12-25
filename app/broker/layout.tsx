export const runtime = 'edge';
import { AgentScope } from '@/components/agents/agent-theme';
import { SupportChat } from '@/components/support/support-chat';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AgentScope>{children}<SupportChat audience="brokers" /></AgentScope>;
}
