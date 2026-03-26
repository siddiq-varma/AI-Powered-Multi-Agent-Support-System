import { AgentContext, ClassifierOutput } from './types';
import { logger } from '../utils/logger';
import { ollamaChat, OllamaMessage } from '../utils/ollama';

const CLASSIFIER_SYSTEM_PROMPT = `You are an intent classification agent for a customer support system.
Analyze the customer message and return ONLY a valid JSON object — no explanation, no markdown, no backticks.
The JSON must follow this exact structure:
{
  "intent": one of ["order_tracking", "refund_request", "technical_issue", "billing_query", "general_inquiry", "escalation_needed"],
  "priority": one of ["low", "medium", "high", "urgent"],
  "confidence": a float between 0.0 and 1.0,
  "entities": an object with any relevant extracted values such as order_id, product_name, email, etc.
}

Priority rules:
- urgent: customer is very angry, threatening, or mentions legal action
- high: customer has been waiting more than 3 days or is blocked completely
- medium: standard issue needing resolution
- low: general question or curiosity

Intent rules:
- escalation_needed: customer explicitly asks for a human, or is extremely frustrated
- order_tracking: any question about order status, shipping, delivery, tracking number
- refund_request: wants money back, return, exchange, or cancel order
- technical_issue: product not working, app bug, login problem, technical error
- billing_query: invoice, charge, payment method, subscription
- general_inquiry: anything else`;

export async function runClassifierAgent(ctx: AgentContext): Promise<ClassifierOutput> {
  const start = Date.now();
  logger.agent('CLASSIFIER', 'Starting', { messageId: ctx.message.id });

  const messages: OllamaMessage[] = [
    { role: 'system', content: CLASSIFIER_SYSTEM_PROMPT },
    { role: 'user', content: ctx.message.content },
  ];

  let raw = '';
  try {
    raw = await ollamaChat(messages, { temperature: 0.1 });

    // Strip markdown code fences if llama3 adds them anyway
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    const result: ClassifierOutput = {
      intent: parsed.intent ?? 'general_inquiry',
      priority: parsed.priority ?? 'medium',
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.7,
      entities: parsed.entities ?? {},
    };

    logger.agent('CLASSIFIER', 'Done', { latency: Date.now() - start, result });
    return result;

  } catch (err) {
    logger.error('CLASSIFIER', { error: err, raw });
    return {
      intent: 'general_inquiry',
      priority: 'medium',
      confidence: 0.0,
      entities: {},
    };
  }
}
