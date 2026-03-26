const OLLAMA_BASE_URL = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434';

export interface OllamaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export async function ollamaChat(
  messages: OllamaMessage[],
  options?: { temperature?: number; model?: string }
): Promise<string> {
  const model = options?.model ?? 'llama3';

  let res: Response;
  try {
    res = await fetch(`${OLLAMA_BASE_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages,
        stream: false,
        options: {
          temperature: options?.temperature ?? 0.3,
        },
      }),
    });
  } catch (err) {
    throw new Error(
      `Ollama is not reachable at ${OLLAMA_BASE_URL}. ` +
      `Make sure Ollama is running (open the Ollama app or run 'ollama serve'). ` +
      `Original error: ${String(err)}`
    );
  }

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama error ${res.status}: ${text}`);
  }

  const data = await res.json();
  return data.message?.content?.trim() ?? '';
}
