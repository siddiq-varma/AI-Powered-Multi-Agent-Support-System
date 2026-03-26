import { AgentContext } from './types';
import { logger } from '../utils/logger';
import { ollamaChat, OllamaMessage } from '../utils/ollama';

const SYNTHESIZER_SYSTEM_PROMPT = `You are a helpful, professional customer support agent.
Your job is to write a clear, empathetic, and accurate reply to the customer.

Rules:
- Be concise but complete. 2-4 sentences is ideal for simple issues, more for complex ones.
- Never make up information. Only use facts provided in the context below.
- If a tool result is provided, reference it directly in your response.
- If knowledge base chunks are provided, use them to answer accurately.
- If the customer is being escalated to a human, acknowledge it warmly and set expectations.
- Match the tone to the priority: calm and helpful for low/medium, extra empathetic for high/urgent.
- Never say "I am an AI" or mention internal system details.
- End with one short follow-up question or offer to help further, unless escalating.`;

function buildSynthesizerPrompt(ctx: AgentContext): string {
  const parts: string[] = [];

  parts.push(`## Customer message\n${ctx.message.content}`);

  parts.push(
    `## Classification\nIntent: ${ctx.classification?.intent}\nPriority: ${ctx.classification?.priority}\nEntities: ${JSON.stringify(ctx.classification?.entities ?? {})}`
  );

  if (ctx.retrieval?.chunks.length) {
    const chunks = ctx.retrieval.chunks
      .map((c, i) => `[${i + 1}] (source: ${c.source}, score: ${c.score.toFixed(2)})\n${c.content}`)
      .join('\n\n');
    parts.push(`## Relevant knowledge base excerpts\n${chunks}`);
  }

  if (ctx.action?.result) {
    parts.push(
      `## Tool result\nTool used: ${ctx.action.toolUsed}\nResult: ${JSON.stringify(ctx.action.result, null, 2)}`
    );
  }

  if (ctx.escalation?.shouldEscalate) {
    parts.push(
      `## Escalation\nThis conversation is being escalated to a human agent.\nReason: ${ctx.escalation.reason}`
    );
  }

  if (ctx.conversationHistory.length > 0) {
    const history = ctx.conversationHistory
      .map(m => `${m.role === 'user' ? 'Customer' : 'Agent'}: ${m.content}`)
      .join('\n');
    parts.push(`## Conversation history\n${history}`);
  }

  parts.push(`\nWrite the agent reply now:`);

  return parts.join('\n\n');
}

export async function runResponseSynthesizer(ctx: AgentContext): Promise<string> {
  const start = Date.now();
  logger.agent('SYNTHESIZER', 'Starting', { sessionId: ctx.message.sessionId });

  const messages: OllamaMessage[] = [
    { role: 'system', content: SYNTHESIZER_SYSTEM_PROMPT },
    { role: 'user', content: buildSynthesizerPrompt(ctx) },
  ];

  try {
    const response = await ollamaChat(messages, { temperature: 0.5 });
    logger.agent('SYNTHESIZER', 'Done', { latency: Date.now() - start, preview: response.slice(0, 80) });
    return response;
  } catch (err) {
    logger.error('SYNTHESIZER', err);
    return "I'm sorry, I encountered an issue processing your request. Please try again or contact support directly.";
  }
}
