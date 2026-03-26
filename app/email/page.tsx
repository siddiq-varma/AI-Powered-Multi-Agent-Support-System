'use client';

import { useState } from 'react';

const priorityCls: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700',
  high:   'bg-amber-100 text-amber-700',
  medium: 'bg-blue-100 text-blue-700',
  low:    'bg-gray-100 text-gray-600',
};

interface AgentReply {
  content: string;
  intent: string;
  priority: string;
  escalated: boolean;
  toolsUsed: string[];
}

export default function EmailPage() {
  const [from, setFrom]       = useState('customer@example.com');
  const [subject, setSubject] = useState('');
  const [body, setBody]       = useState('');
  const [sending, setSending] = useState(false);
  const [reply, setReply]     = useState<AgentReply | null>(null);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim() || sending) return;
    setSending(true);
    setReply(null);
    try {
      const content = subject.trim()
        ? `Subject: ${subject.trim()}\n\n${body.trim()}`
        : body.trim();

      const res = await fetch('/api/channels/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: from.trim() || 'anonymous',
          sessionId: crypto.randomUUID(),
          content,
          metadata: { from, subject },
        }),
      });
      const data = await res.json();
      setReply(data);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-h-full bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 py-5">
        <h1 className="text-xl font-semibold text-gray-900">Email Support</h1>
        <p className="text-sm text-gray-500 mt-0.5">Simulate sending a support email</p>
      </header>

      <main className="px-8 py-6 max-w-3xl space-y-6">

        {/* Compose */}
        <section className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-base font-semibold text-gray-800 mb-4">Compose Email</h2>
          <form onSubmit={send} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From</label>
              <input
                type="email"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={from}
                onChange={e => setFrom(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
              <input
                type="text"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g. Problem with my order"
                value={subject}
                onChange={e => setSubject(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
              <textarea
                rows={5}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Describe your issue in detail…"
                value={body}
                onChange={e => setBody(e.target.value)}
              />
            </div>
            <button
              type="submit"
              disabled={sending || !body.trim()}
              className="bg-blue-600 text-white text-sm px-5 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending ? 'Sending…' : 'Send Email'}
            </button>
          </form>
        </section>

        {/* Reply */}
        {reply && (
          <section className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <h2 className="text-base font-semibold text-gray-800">Agent Reply</h2>
              <span className="text-xs text-gray-400">via email channel</span>
            </div>

            <div className="flex flex-wrap gap-2 mb-4">
              <span className="text-xs bg-gray-100 text-gray-700 rounded px-2 py-0.5">
                intent: {reply.intent?.replace(/_/g, ' ')}
              </span>
              {reply.priority && (
                <span className={`text-xs rounded px-2 py-0.5 font-medium ${priorityCls[reply.priority] ?? 'bg-gray-100 text-gray-600'}`}>
                  {reply.priority}
                </span>
              )}
              {reply.escalated && (
                <span className="text-xs bg-red-100 text-red-700 rounded px-2 py-0.5 font-medium">escalated</span>
              )}
              {reply.toolsUsed?.length > 0 && (
                <span className="text-xs bg-indigo-50 text-indigo-700 rounded px-2 py-0.5">
                  tool: {reply.toolsUsed[0]}
                </span>
              )}
            </div>

            <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
              <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{reply.content}</p>
            </div>
          </section>
        )}

      </main>
    </div>
  );
}
