import { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function ChatPanel({ matchId = 'demo', messages, onRequireAuth }) {
  const token = useAuthStore((s) => s.token);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSend(e) {
    e.preventDefault();
    if (!token) {
      onRequireAuth?.();
      return;
    }
    if (!text.trim()) return;

    setSending(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send message');
      setText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex flex-col rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
          <MessageSquare className="h-4 w-4 text-emerald-400" />
          Fan Chat
        </h3>
        <span className="text-xs text-slate-500">AI Moderated</span>
      </div>

      <div className="h-60 space-y-2 overflow-y-auto rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
        {messages.length === 0 ? (
          <p className="py-16 text-center text-xs text-slate-500">
            No messages yet. Start the match banter!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-sm">
              <span className="font-semibold text-emerald-400">{m.userName}: </span>
              <span className="text-slate-200">{m.text}</span>
            </div>
          ))
        )}
      </div>

      {error && (
        <p className="mt-2 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={token ? 'Say something about the match...' : 'Sign in to chat...'}
          className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send chat message"
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
