import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const tickets = db.prepare('SELECT * FROM tickets ORDER BY created_at DESC').all();
    return NextResponse.json(tickets);
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
