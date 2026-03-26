import { v4 as uuid } from 'uuid';
import { IncomingMessage, AgentContext, FinalResponse, ClassifierOutput, RetrievalOutput, ActionOutput, EscalationOutput } from './types';
import { runClassifierAgent } from './classifier';
import { runRetrievalAgent } from './retrieval';
import { runActionAgent } from './action';
import { runEscalationAgent } from './escalation';
import { runResponseSynthesizer } from './response-synthesizer';
import { getConversationHistory, saveConversationTurn } from '../db';
import { logger } from '../utils/logger';

export async function runOrchestrator(message: IncomingMessage): Promise<FinalResponse> {
  logger.agent('ORCHESTRATOR', 'Received message', { id: message.id, channel: message.channel });
  const latencies: Record<string, number> = {};

  const ctx: AgentContext = {
    message,
    conversationHistory: getConversationHistory(message.sessionId),
  };

  const safeTime = async <T>(name: string, fn: () => Promise<T>, fallback: T): Promise<T> => {
    const s = Date.now();
    try {
      const result = await fn();
      latencies[name] = Date.now() - s;
      return result;
    } catch (err) {
      latencies[name] = Date.now() - s;
      logger.error('ORCHESTRATOR', { agent: name, error: String(err) });
      return fallback;
    }
  };

  const classifierFallback: ClassifierOutput = {
    intent: 'general_inquiry',
    priority: 'medium',
    confidence: 0.0,
    entities: {},
  };

  const retrievalFallback: RetrievalOutput = {
    chunks: [],
    queryUsed: message.content,
  };

  const actionFallback: ActionOutput = {
    toolUsed: null,
    result: null,
    success: false,
    error: 'Agent skipped due to upstream failure',
  };

  const escalationFallback: EscalationOutput = {
    shouldEscalate: false,
  };

  ctx.classification = await safeTime('classifier', () => runClassifierAgent(ctx), classifierFallback);
  ctx.retrieval = await safeTime('retrieval', () => runRetrievalAgent(ctx), retrievalFallback);

  if (['order_tracking', 'refund_request', 'technical_issue', 'escalation_needed'].includes(ctx.classification.intent)) {
    ctx.action = await safeTime('action', () => runActionAgent(ctx), actionFallback);
  }

  ctx.escalation = await safeTime('escalation', () => runEscalationAgent(ctx), escalationFallback);

  // Synthesizer always runs — even if every upstream agent failed
  const content = await safeTime(
    'synthesizer',
    () => runResponseSynthesizer(ctx),
    "I'm sorry, I'm unable to process your request right now. Please contact support directly."
  );

  const response: FinalResponse = {
    sessionId: message.sessionId,
    content,
    intent: ctx.classification.intent,
    priority: ctx.classification.priority,
    escalated: ctx.escalation.shouldEscalate,
    toolsUsed: ctx.action?.toolUsed ? [ctx.action.toolUsed] : [],
    agentLatencies: latencies,
    timestamp: new Date(),
  };

  saveConversationTurn(message.sessionId, message.userId, message.channel, message.content, response);
  logger.agent('ORCHESTRATOR', 'Complete', { sessionId: message.sessionId, intent: response.intent });

  return response;
}
