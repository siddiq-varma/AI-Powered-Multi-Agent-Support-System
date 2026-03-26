import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

const DB_PATH = path.join(DATA_DIR, 'support.db');
export const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Auto-create tables on first run
db.exec(`
  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    channel TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    intent TEXT,
    priority TEXT,
    escalated INTEGER DEFAULT 0,
    tools_used TEXT,
    agent_latencies TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tickets (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    status TEXT DEFAULT 'open' CHECK(status IN ('open','in_progress','resolved','escalated')),
    priority TEXT,
    intent TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id);
  CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);

  CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    customer_id TEXT NOT NULL REFERENCES customers(id),
    status TEXT DEFAULT 'processing' CHECK(status IN (
      'processing','confirmed','shipped','out_for_delivery','delivered','cancelled','refunded'
    )),
    total_amount REAL NOT NULL,
    items TEXT NOT NULL,
    carrier TEXT,
    tracking_number TEXT,
    estimated_delivery TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS refunds (
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id),
    customer_id TEXT NOT NULL REFERENCES customers(id),
    reason TEXT NOT NULL,
    amount REAL NOT NULL,
    status TEXT DEFAULT 'initiated' CHECK(status IN (
      'initiated','under_review','approved','rejected','processed'
    )),
    created_at TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
  CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
`);

// ── Customer & Order helpers ──────────────────────────────────────────────────

export function getCustomerByEmail(email: string) {
  return db.prepare('SELECT * FROM customers WHERE email = ?').get(email) as any;
}

export function getOrderByNumber(orderNumber: string) {
  return db.prepare(`
    SELECT o.*, c.name AS customer_name, c.email AS customer_email
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    WHERE o.order_number = ?
  `).get(orderNumber) as any;
}

export function getOrdersByCustomer(customerId: string) {
  return db.prepare(
    `SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC`
  ).all(customerId) as any[];
}

export function createRefund(
  orderId: string,
  customerId: string,
  reason: string,
  amount: number
) {
  const id = 'REF-' + Date.now();
  db.prepare(`
    INSERT INTO refunds (id, order_id, customer_id, reason, amount, status)
    VALUES (?, ?, ?, ?, ?, 'initiated')
  `).run(id, orderId, customerId, reason, amount);
  db.prepare(
    `UPDATE orders SET status = 'refunded', updated_at = datetime('now') WHERE id = ?`
  ).run(orderId);
  return { id, status: 'initiated', amount };
}

export function createSupportTicket(
  sessionId: string,
  userId: string,
  issue: string,
  priority: string,
  intent: string
) {
  const id = 'TKT-' + Date.now();
  db.prepare(`
    INSERT INTO tickets (id, session_id, user_id, status, priority, intent)
    VALUES (?, ?, ?, 'open', ?, ?)
  `).run(id, sessionId, userId, priority, intent);
  return { id, status: 'open', priority, intent };
}

export function updateTicketStatus(ticketId: string, status: string) {
  db.prepare(
    `UPDATE tickets SET status = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(status, ticketId);
  return { ticketId, status };
}

// ── Conversation helpers ──────────────────────────────────────────────────────

// Helper: get conversation history for a session
export function getConversationHistory(sessionId: string) {
  return db.prepare(
    `SELECT role, content FROM messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 20`
  ).all(sessionId) as Array<{ role: 'user' | 'assistant'; content: string }>;
}

// Helper: save a conversation turn
export function saveConversationTurn(
  sessionId: string,
  userId: string,
  channel: string,
  userMessage: string,
  response: any
) {
  const insertMsg = db.prepare(`
    INSERT INTO messages (id, session_id, role, content, intent, priority, escalated, tools_used, agent_latencies)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Ensure conversation row exists
  db.prepare(`
    INSERT OR IGNORE INTO conversations (id, session_id, user_id, channel)
    VALUES (?, ?, ?, ?)
  `).run(crypto.randomUUID(), sessionId, userId, channel);

  // Save user message
  insertMsg.run(
    crypto.randomUUID(), sessionId, 'user', userMessage,
    null, null, 0, null, null
  );

  // Save assistant response
  insertMsg.run(
    crypto.randomUUID(), sessionId, 'assistant', response.content,
    response.intent, response.priority,
    response.escalated ? 1 : 0,
    JSON.stringify(response.toolsUsed),
    JSON.stringify(response.agentLatencies)
  );
}
