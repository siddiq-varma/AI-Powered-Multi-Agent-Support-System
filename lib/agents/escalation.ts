import { AgentContext, EscalationOutput } from './types';
import { logger } from '../utils/logger';

export async function runEscalationAgent(ctx: AgentContext): Promise<EscalationOutput> {
  const start = Date.now();
  logger.agent('ESCALATION', 'Starting', { messageId: ctx.message.id });

  // MOCK — escalation logic
  const shouldEscalate =
    ctx.classification?.intent === 'escalation_needed' ||
    (ctx.classification?.priority === 'urgent' && (ctx.classification?.confidence ?? 1) < 0.6);

  const result: EscalationOutput = {
    shouldEscalate,
    reason: shouldEscalate ? 'Low confidence or explicit escalation intent' : undefined,
    assignedTo: shouldEscalate ? 'human-agent-queue' : undefined,
  };

  logger.agent('ESCALATION', 'Done', { latency: Date.now() - start, shouldEscalate });
  return result;
}
