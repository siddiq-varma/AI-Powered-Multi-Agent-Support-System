'use client';

import { useRef, useState, useEffect } from 'react';

interface Message {
  role: 'user' | 'agent';
  content: string;
  intent?: string;
  priority?: string;
  escalated?: boolean;
  toolsUsed?: string[];
}

const priorityCls: Record<string, string> = {
  urgent: 'bg-red-100 text-red-700',
  high:   'bg-amber-100 text-amber-700',
  medium: 'bg-blue-100 text-blue-700',
  low:    'bg-gray-100 text-gray-600',
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput]       = useState('');
  const [loading, setLoading]   = useState(false);
  const sessionId = useRef(crypto.randomUUID());
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: text }]);
    setLoading(true);

    try {
      const res = await fetch('/api/channels/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: 'demo-user',
          sessionId: sessionId.current,
          content: text,
          metadata: {},
        }),
      });
      const data = await res.json();
      setMessages(prev => [...prev, {
        role: 'agent',
        content: data.content ?? 'Sorry, no response received.',
        intent: data.intent,
        priority: data.priority,
        escalated: data.escalated,
        toolsUsed: data.toolsUsed,
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'agent',
        content: 'Connection error. Please try again.',
      }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-49px)]">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <h1 className="text-lg font-semibold text-gray-900">Live Chat Support</h1>
        <p className="text-xs text-gray-400 font-mono mt-0.5">session: {sessionId.current.slice(0, 18)}…</p>
      </header>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 bg-gray-50">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 text-sm pt-12">
            Send a message to start the conversation.
          </p>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[70%] ${msg.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
              <div className={`rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-sm'
                  : 'bg-white border border-gray-200 text-gray-800 rounded-bl-sm'
              }`}>
                {msg.content}
              </div>
              {msg.role === 'agent' && (msg.intent || msg.toolsUsed?.length) && (
                <div className="flex flex-wrap gap-1.5 px-1">
                  {msg.intent && (
                    <span className="text-xs text-gray-500">intent: <span className="text-gray-700">{msg.intent.replace(/_/g, ' ')}</span></span>
                  )}
                  {msg.priority && (
                    <>
                      <span className="text-xs text-gray-400">·</span>
                      <span className={`text-xs rounded px-1.5 py-0.5 font-medium ${priorityCls[msg.priority] ?? 'bg-gray-100 text-gray-600'}`}>
                        {msg.priority}
                      </span>
                    </>
                  )}
                  {msg.toolsUsed && msg.toolsUsed.length > 0 && (
                    <>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-500">tool: <span className="text-gray-700">{msg.toolsUsed[0]}</span></span>
                    </>
                  )}
                  {msg.escalated && (
                    <>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs bg-red-100 text-red-700 rounded px-1.5 py-0.5 font-medium">escalated</span>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-2.5 text-sm text-gray-400 italic">
              Typing…
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="bg-white border-t border-gray-200 px-6 py-4">
        <form
          onSubmit={e => { e.preventDefault(); send(); }}
          className="flex gap-3"
        >
          <input
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Type a message…"
            value={input}
            onChange={e => setInput(e.target.value)}
            disabled={loading}
            autoFocus
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="bg-blue-600 text-white text-sm px-5 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
