import { NextRequest, NextResponse } from 'next/server';
import { v4 as uuid } from 'uuid';
import { runOrchestrator } from '@/lib/agents/orchestrator';

export async function GET() {
  return NextResponse.json({ endpoint: 'POST /api/channels/ticket', body: { userId: 'string', sessionId: 'string', content: 'string', metadata: {} } });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const response = await runOrchestrator({
      id: uuid(),
      channel: 'ticket',
      userId: body.userId ?? 'anonymous',
      sessionId: body.sessionId ?? uuid(),
      content: body.content,
      metadata: body.metadata ?? {},
      timestamp: new Date(),
    });
    return NextResponse.json(response);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
