export const runtime = 'edge';
import { AgentScope } from '@/components/agents/agent-theme';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AgentScope>{children}</AgentScope>;
}
