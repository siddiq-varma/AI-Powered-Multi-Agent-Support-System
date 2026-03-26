const QDRANT_URL = process.env.QDRANT_URL ?? 'http://localhost:6333';
const COLLECTION_NAME = 'support_kb';
const VECTOR_SIZE = 768; // nomic-embed-text output dimension

export async function ensureCollection(): Promise<void> {
  const check = await fetch(`${QDRANT_URL}/collections/${COLLECTION_NAME}`);
  if (check.ok) return;

  const res = await fetch(`${QDRANT_URL}/collections/${COLLECTION_NAME}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vectors: {
        size: VECTOR_SIZE,
        distance: 'Cosine',
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`Failed to create Qdrant collection: ${await res.text()}`);
  }
}

export async function upsertChunks(
  chunks: Array<{
    id: number;
    vector: number[];
    content: string;
    source: string;
    chunkIndex: number;
  }>
): Promise<void> {
  const points = chunks.map(c => ({
    id: c.id,
    vector: c.vector,
    payload: {
      content: c.content,
      source: c.source,
      chunkIndex: c.chunkIndex,
    },
  }));

  const res = await fetch(`${QDRANT_URL}/collections/${COLLECTION_NAME}/points`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ points }),
  });

  if (!res.ok) {
    throw new Error(`Qdrant upsert failed: ${await res.text()}`);
  }
}

export async function searchSimilar(
  queryVector: number[],
  topK: number = 3,
): Promise<Array<{ content: string; source: string; score: number }>> {
  const res = await fetch(
    `${QDRANT_URL}/collections/${COLLECTION_NAME}/points/search`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        vector: queryVector,
        limit: topK,
        with_payload: true,
      }),
    }
  );

  if (!res.ok) {
    throw new Error(`Qdrant search failed: ${await res.text()}`);
  }

  const data = await res.json();
  return data.result.map((r: any) => ({
    content: r.payload.content,
    source: r.payload.source,
    score: r.score,
  }));
}
