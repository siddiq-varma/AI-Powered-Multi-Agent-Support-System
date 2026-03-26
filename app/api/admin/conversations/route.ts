import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const rows = db.prepare(`
      SELECT
        a.id,
        a.session_id,
        a.intent,
        a.priority,
        a.escalated,
        a.created_at,
        a.content AS assistant_content,
        u.content AS user_content,
        c.channel
      FROM messages a
      JOIN messages u ON u.session_id = a.session_id AND u.role = 'user'
      JOIN conversations c ON c.session_id = a.session_id
      WHERE a.role = 'assistant'
        AND u.created_at = (
          SELECT MAX(u2.created_at) FROM messages u2
          WHERE u2.session_id = a.session_id AND u2.role = 'user'
            AND u2.created_at <= a.created_at
        )
      ORDER BY a.created_at DESC
      LIMIT 20
    `).all();
    return NextResponse.json(rows);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
