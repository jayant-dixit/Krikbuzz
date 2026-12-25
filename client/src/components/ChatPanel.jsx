import { useState } from 'react';
import { Send } from 'lucide-react';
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
    <section className="flex flex-col rounded-2xl border border-white/[0.06] bg-[#1A1D21] p-5 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Fan Chat</h3>
        <span className="inline-flex items-center gap-1 text-[11px] text-[#4ADE80]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
          Moderated
        </span>
      </div>

      <div className="h-56 space-y-2 overflow-y-auto rounded-xl bg-[#16191D] p-3 border border-white/[0.04]">
        {messages.length === 0 ? (
          <p className="py-16 text-center text-xs text-zinc-500">
            No messages yet. Start the match banter!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="text-xs leading-relaxed sm:text-sm">
              <span className="font-semibold text-[#4ADE80]">{m.userName}: </span>
              <span className="text-zinc-200">{m.text}</span>
            </div>
          ))
        )}
      </div>

      {error && (
        <p className="mt-2.5 rounded-xl bg-[#DC2626]/15 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={token ? 'Say something about the match...' : 'Sign in to chat...'}
          className="min-w-0 flex-1 rounded-full border border-white/[0.08] bg-[#24282E] px-4 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#22C55E] focus:outline-none sm:text-sm"
        />
        <button
          type="submit"
          disabled={sending}
          aria-label="Send chat message"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-[#0B120E] transition hover:bg-[#4ADE80] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
