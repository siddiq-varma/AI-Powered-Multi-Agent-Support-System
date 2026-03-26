import { AgentContext, RetrievalOutput } from './types';
import { logger } from '../utils/logger';
import { getEmbedding } from '../utils/embeddings';
import { searchSimilar } from '../utils/qdrant';

export async function runRetrievalAgent(ctx: AgentContext): Promise<RetrievalOutput> {
  const start = Date.now();
  logger.agent('RETRIEVAL', 'Starting', { messageId: ctx.message.id });

  try {
    // Prepend intent hint to improve embedding relevance
    const intentHint = ctx.classification?.intent
      ? `${ctx.classification.intent.replace(/_/g, ' ')}: `
      : '';
    const query = intentHint + ctx.message.content;

    const queryVector = await getEmbedding(query);
    const results = await searchSimilar(queryVector, 3);

    // Only keep chunks above a relevance threshold
    const filtered = results.filter(r => r.score > 0.5);

    logger.agent('RETRIEVAL', 'Done', {
      latency: Date.now() - start,
      chunksFound: filtered.length,
      sources: filtered.map(r => r.source),
    });

    return {
      chunks: filtered,
      queryUsed: query,
    };
  } catch (err) {
    logger.error('RETRIEVAL', err);
    return { chunks: [], queryUsed: ctx.message.content };
  }
}
