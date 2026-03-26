'use client';

import { useState, useEffect, useCallback } from 'react';

interface Ticket {
  id: string;
  session_id: string;
  user_id: string;
  status: string;
  priority: string | null;
  intent: string | null;
  created_at: string;
}

const statusCls: Record<string, string> = {
  open:        'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  resolved:    'bg-green-100 text-green-800',
  escalated:   'bg-red-100 text-red-800',
};

const priorityCls: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700',
  high:   'bg-amber-100 text-amber-700',
  medium: 'bg-blue-100 text-blue-700',
  low:    'bg-gray-100 text-gray-600',
};

function Badge({ label, cls }: { label: string; cls: string }) {
  return (
    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

export default function TicketsPage() {
  const [userId, setUserId]     = useState('demo-user');
  const [message, setMessage]   = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult]     = useState<{ content: string; ticketId?: string } | null>(null);
  const [tickets, setTickets]   = useState<Ticket[]>([]);
  const [loadingList, setLoadingList] = useState(true);

  const fetchTickets = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await fetch('/api/admin/tickets');
      setTickets(await res.json());
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || submitting) return;
    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch('/api/channels/ticket', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: userId.trim() || 'demo-user',
          sessionId: crypto.randomUUID(),
          content: message.trim(),
          metadata: {},
        }),
      });
      const data = await res.json();
      setResult({
        content: data.content ?? 'Ticket submitted.',
        ticketId: data.toolsUsed?.includes('create_support_ticket')
          ? data.toolsUsed[0]
          : undefined,
      });
      setMessage('');
      await fetchTickets();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-full bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 py-5">
        <h1 className="text-xl font-semibold text-gray-900">Ticket Portal</h1>
        <p className="text-sm text-gray-500 mt-0.5">Submit a support request or view existing tickets</p>
      </header>

      <main className="px-8 py-6 space-y-8 max-w-4xl">

        {/* Submit form */}
        <section className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Submit a Ticket</h2>
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Your User ID</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={userId}
                onChange={e => setUserId(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                rows={4}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe your issue…"
                value={message}
                onChange={e => setMessage(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="bg-blue-600 text-white text-sm px-5 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Submitting…' : 'Submit Ticket'}
            </button>
          </form>

          {result && (
            <div className="mt-5 bg-gray-50 border border-gray-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Agent Response</p>
              <p className="text-sm text-gray-800 whitespace-pre-wrap">{result.content}</p>
            </div>
          )}
        </section>

        {/* Ticket list */}
        <section>
          <div className="flex items-center gap-3 mb-3">
            <h2 className="text-base font-semibold text-gray-800">All Tickets</h2>
            <span className="text-xs bg-gray-200 text-gray-600 rounded-full px-2 py-0.5">{tickets.length}</span>
            <button
              onClick={fetchTickets}
              className="ml-auto text-xs text-blue-600 hover:underline"
            >
              Refresh
            </button>
          </div>

          {loadingList ? (
            <p className="text-sm text-gray-400">Loading…</p>
          ) : tickets.length === 0 ? (
            <p className="text-sm text-gray-400">No tickets yet. Submit one above.</p>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    {['Ticket ID', 'User', 'Status', 'Priority', 'Intent', 'Created'].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {tickets.map(t => (
                    <tr key={t.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs text-gray-700">{t.id}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">{t.user_id}</td>
                      <td className="px-4 py-3 whitespace-nowrap"><Badge label={t.status} cls={statusCls[t.status] ?? 'bg-gray-100 text-gray-700'} /></td>
                      <td className="px-4 py-3 whitespace-nowrap">{t.priority ? <Badge label={t.priority} cls={priorityCls[t.priority] ?? 'bg-gray-100 text-gray-700'} /> : '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">{t.intent?.replace(/_/g, ' ') ?? '—'}</td>
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-gray-500">{t.created_at.slice(0, 16).replace('T', ' ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
