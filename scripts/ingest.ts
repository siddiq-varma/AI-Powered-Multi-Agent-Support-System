import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getEmbedding } from '../lib/utils/embeddings';
import { ensureCollection, upsertChunks } from '../lib/utils/qdrant';

const KB_DIR = path.join(process.cwd(), 'knowledge-base');
const CHUNK_SIZE = 400;   // characters per chunk
const CHUNK_OVERLAP = 80; // overlap between chunks

function chunkText(text: string, size: number, overlap: number): string[] {
  const chunks: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + size, text.length);
    chunks.push(text.slice(start, end).trim());
    start += size - overlap;
  }
  return chunks.filter(c => c.length > 40);
}

async function ingest() {
  // Prerequisites check
  try {
    const health = await fetch('http://localhost:6333/healthz');
    if (!health.ok) throw new Error('Unhealthy response');
  } catch {
    console.error('ERROR: Qdrant is not reachable at http://localhost:6333');
    console.error('Start it with: docker compose up -d  (or run the qdrant binary)');
    process.exit(1);
  }

  try {
    const tags = await fetch('http://localhost:11434/api/tags');
    const data = await tags.json() as { models: Array<{ name: string }> };
    const hasEmbed = data.models.some(m => m.name.startsWith('nomic-embed-text'));
    if (!hasEmbed) {
      console.error('ERROR: nomic-embed-text model not found in Ollama.');
      console.error('Run: ollama pull nomic-embed-text');
      process.exit(1);
    }
  } catch {
    console.error('ERROR: Ollama is not reachable at http://localhost:11434');
    process.exit(1);
  }

  console.log('✓ Prerequisites OK\n');
  console.log('Starting knowledge base ingestion...');
  await ensureCollection();

  const files = fs.readdirSync(KB_DIR).filter(f => f.endsWith('.md'));
  console.log(`Found ${files.length} documents\n`);

  let totalChunks = 0;

  for (const file of files) {
    const content = fs.readFileSync(path.join(KB_DIR, file), 'utf-8');
    const chunks = chunkText(content, CHUNK_SIZE, CHUNK_OVERLAP);
    process.stdout.write(`  ${file}: ${chunks.length} chunks  `);

    const toUpsert: Array<{
      id: number;
      vector: number[];
      content: string;
      source: string;
      chunkIndex: number;
    }> = [];

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const hash = crypto
        .createHash('md5')
        .update(`${file}-${i}`)
        .digest('hex')
        .slice(0, 8);
      const numericId = parseInt(hash, 16);

      const vector = await getEmbedding(chunk);
      toUpsert.push({ id: numericId, vector, content: chunk, source: file, chunkIndex: i });
      process.stdout.write('.');
    }

    await upsertChunks(toUpsert);
    console.log(' ✓');
    totalChunks += chunks.length;
  }

  console.log(`\nIngestion complete. ${totalChunks} chunks across ${files.length} documents.`);
}

ingest().catch(err => {
  console.error('Ingestion failed:', err);
  process.exit(1);
});
