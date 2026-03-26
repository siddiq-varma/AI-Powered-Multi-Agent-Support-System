import { db } from '@/lib/db';

// ── Types ─────────────────────────────────────────────────────────────────────

interface ConversationRow {
  id: string; session_id: string; intent: string | null; priority: string | null;
  escalated: number; created_at: string; assistant_content: string;
  user_content: string; channel: string;
}

interface TicketRow {
  id: string; session_id: string; user_id: string; status: string;
  priority: string | null; intent: string | null; created_at: string;
}

interface OrderRow {
  id: string; order_number: string; customer_name: string; status: string;
  total_amount: number; items: string; carrier: string | null;
  estimated_delivery: string | null; created_at: string;
}

// ── Data fetchers ─────────────────────────────────────────────────────────────

function fetchConversations(): ConversationRow[] {
  return db.prepare(`
    SELECT a.id, a.session_id, a.intent, a.priority, a.escalated, a.created_at,
           a.content AS assistant_content, u.content AS user_content, c.channel
    FROM messages a
    JOIN conversations c ON c.session_id = a.session_id
    JOIN messages u ON u.session_id = a.session_id AND u.role = 'user'
      AND u.created_at = (
        SELECT MAX(u2.created_at) FROM messages u2
        WHERE u2.session_id = a.session_id AND u2.role = 'user'
          AND u2.created_at <= a.created_at
      )
    WHERE a.role = 'assistant'
    ORDER BY a.created_at DESC LIMIT 20
  `).all() as ConversationRow[];
}

function fetchTickets(): TicketRow[] {
  return db.prepare(
    `SELECT * FROM tickets ORDER BY created_at DESC LIMIT 20`
  ).all() as TicketRow[];
}

function fetchOrders(): OrderRow[] {
  return db.prepare(`
    SELECT o.*, c.name AS customer_name
    FROM orders o
    JOIN customers c ON o.customer_id = c.id
    ORDER BY o.created_at DESC
  `).all() as OrderRow[];
}

// ── Badge helpers ─────────────────────────────────────────────────────────────

function Badge({ label, cls }: { label: string; cls: string }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

const channelCls: Record<string, string> = {
  chat: 'bg-blue-100 text-blue-800', email: 'bg-gray-100 text-gray-800',
  ticket: 'bg-amber-100 text-amber-800',
};
const priorityCls: Record<string, string> = {
  urgent: 'bg-red-100 text-red-800', high: 'bg-amber-100 text-amber-800',
  medium: 'bg-blue-100 text-blue-800', low: 'bg-gray-100 text-gray-800',
};
const ticketStatusCls: Record<string, string> = {
  open: 'bg-yellow-100 text-yellow-800', in_progress: 'bg-blue-100 text-blue-800',
  resolved: 'bg-green-100 text-green-800', escalated: 'bg-red-100 text-red-800',
};
const orderStatusCls: Record<string, string> = {
  processing: 'bg-gray-100 text-gray-700', confirmed: 'bg-blue-100 text-blue-800',
  shipped: 'bg-indigo-100 text-indigo-800', out_for_delivery: 'bg-purple-100 text-purple-800',
  delivered: 'bg-green-100 text-green-800', cancelled: 'bg-red-100 text-red-800',
  refunded: 'bg-orange-100 text-orange-800',
};

function SectionHeader({ title, count }: { title: string; count: number }) {
  return (
    <div className="flex items-center gap-3 mb-3">
      <h2 className="text-base font-semibold text-gray-800">{title}</h2>
      <span className="text-xs bg-gray-200 text-gray-600 rounded-full px-2 py-0.5">{count}</span>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AdminPage() {
  const conversations = fetchConversations();
  const tickets       = fetchTickets();
  const orders        = fetchOrders();

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 py-5">
        <h1 className="text-xl font-semibold text-gray-900">Support Dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {conversations.length} conversations · {tickets.length} tickets · {orders.length} orders
        </p>
      </header>

      <main className="px-8 py-6 space-y-10">

        {/* ── Conversations ── */}
        <section>
          <SectionHeader title="Recent Conversations" count={conversations.length} />
          {conversations.length === 0 ? (
            <p className="text-sm text-gray-400">No conversations yet.</p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Time', 'Channel', 'Intent', 'Priority', 'Esc.', 'User message', 'Response'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {conversations.map(row => (
                    <tr key={row.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500 font-mono text-xs">{row.created_at.slice(0, 19).replace('T', ' ')}</td>
                      <td className="px-4 py-3 whitespace-nowrap"><Badge label={row.channel} cls={channelCls[row.channel] ?? 'bg-gray-100 text-gray-800'} /></td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">{row.intent?.replace(/_/g, ' ') ?? '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap">{row.priority ? <Badge label={row.priority} cls={priorityCls[row.priority] ?? 'bg-gray-100 text-gray-800'} /> : '—'}</td>
                      <td className="px-4 py-3 text-center">{row.escalated ? <span className="text-red-500 font-bold">✓</span> : <span className="text-gray-300">—</span>}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{row.user_content.slice(0, 80)}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{row.assistant_content.slice(0, 80)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ── Tickets ── */}
        <section>
          <SectionHeader title="Support Tickets" count={tickets.length} />
          {tickets.length === 0 ? (
            <p className="text-sm text-gray-400">No tickets yet.</p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Ticket ID', 'Session', 'User', 'Status', 'Priority', 'Intent', 'Created'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tickets.map(t => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-700">{t.id}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500 max-w-[120px] truncate">{t.session_id}</td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{t.user_id}</td>
                      <td className="px-4 py-3 whitespace-nowrap"><Badge label={t.status} cls={ticketStatusCls[t.status] ?? 'bg-gray-100 text-gray-700'} /></td>
                      <td className="px-4 py-3 whitespace-nowrap">{t.priority ? <Badge label={t.priority} cls={priorityCls[t.priority] ?? 'bg-gray-100 text-gray-800'} /> : '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{t.intent?.replace(/_/g, ' ') ?? '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-gray-500 font-mono text-xs">{t.created_at.slice(0, 19).replace('T', ' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* ── Orders ── */}
        <section>
          <SectionHeader title="Orders" count={orders.length} />
          {orders.length === 0 ? (
            <p className="text-sm text-gray-400">No orders yet. Run <code className="bg-gray-100 px-1 rounded">npm run seed</code></p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Order #', 'Customer', 'Status', 'Total', 'Items', 'Carrier', 'Est. Delivery'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {orders.map(o => {
                    const items = JSON.parse(o.items) as Array<{ name: string; qty: number }>;
                    const itemSummary = items.map(i => `${i.name}${i.qty > 1 ? ` ×${i.qty}` : ''}`).join(', ');
                    return (
                      <tr key={o.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-mono text-xs font-medium text-gray-800">{o.order_number}</td>
                        <td className="px-4 py-3 text-gray-700">{o.customer_name}</td>
                        <td className="px-4 py-3 whitespace-nowrap"><Badge label={o.status.replace(/_/g, ' ')} cls={orderStatusCls[o.status] ?? 'bg-gray-100 text-gray-700'} /></td>
                        <td className="px-4 py-3 text-gray-700 font-medium">${o.total_amount.toFixed(2)}</td>
                        <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate text-xs">{itemSummary}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs">{o.carrier ?? '—'}</td>
                        <td className="px-4 py-3 text-gray-500 text-xs whitespace-nowrap">{o.estimated_delivery ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

      </main>
    </div>
  );
}
