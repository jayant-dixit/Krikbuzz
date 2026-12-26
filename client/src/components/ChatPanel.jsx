import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Send } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';
import { useMatchStore } from '../store/useMatchStore.js';
import { API_URL } from '../config/api.js';

const REACTIONS = [
  { id: 'cheers', emoji: '🍻', label: 'Cheers' },
  { id: 'popcorn', emoji: '🍿', label: 'Popcorn' },
  { id: 'poppers', emoji: '🎉', label: 'Poppers' },
  { id: 'heartbreak', emoji: '💔', label: 'Heartbreak' },
];

export default function ChatPanel({ matchId = 'demo', messages, onRequireAuth }) {
  const token = useAuthStore((s) => s.token);
  const reactionCounts = useMatchStore((s) => s.reactionCounts);
  const lastReactionEvent = useMatchStore((s) => s.lastReactionEvent);

  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const [bursts, setBursts] = useState([]);

  const listRef = useRef(null);

  // Auto-scroll smoothly as fast messages arrive
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTo({
        top: listRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages.length]);

  // Spawn visual burst whenever a reaction event arrives
  useEffect(() => {
    if (!lastReactionEvent) return;
    const { id, reaction } = lastReactionEvent;

    if (reaction === 'poppers') {
      confetti({
        particleCount: 35,
        spread: 60,
        origin: { y: 0.78 },
        colors: ['#22C55E', '#F59E0B', '#38BDF8', '#F43F5E'],
        disableForReducedMotion: true,
      });
    }

    const emoji = REACTIONS.find((r) => r.id === reaction)?.emoji || '✨';
    const particles = Array.from({ length: reaction === 'popcorn' ? 6 : 4 }).map((_, idx) => ({
      key: `${id}-${idx}`,
      emoji,
      reaction,
      xOffset: (idx - 2) * 24 + (Math.random() * 14 - 7),
      rotate: Math.random() * 80 - 40,
    }));

    setBursts((prev) => [...prev.slice(-18), ...particles]);

    const timer = setTimeout(() => {
      setBursts((prev) => prev.filter((p) => !p.key.startsWith(`${id}-`)));
    }, 1100);

    return () => clearTimeout(timer);
  }, [lastReactionEvent]);

  async function triggerReaction(type) {
    try {
      await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/reactions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
    } catch {
      // Ignore transient network errors on quick taps
    }
  }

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
    <section className="relative flex flex-col">
      {/* Minimal Header (no outer card boundary) */}
      <div className="mb-2.5 flex items-center justify-between px-1">
        <h3 className="text-sm font-semibold text-white">Fan Chat</h3>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-[#4ADE80]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E] animate-pulse" />
          Live Stream
        </span>
      </div>

      {/* Floating individual message cards */}
      <div
        ref={listRef}
        className="h-60 space-y-2 overflow-y-auto pr-1"
      >
        {messages.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.06] bg-[#1A1D21]/80 py-14 text-center text-xs text-zinc-500">
            No messages yet. Start the match banter!
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((m) => (
              <motion.div
                key={m.id}
                layout="position"
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="rounded-2xl border border-white/[0.06] bg-[#1A1D21]/90 px-3.5 py-2 text-xs leading-relaxed shadow-md sm:text-sm"
              >
                <span className="font-semibold text-[#4ADE80]">{m.userName} </span>
                <span className="text-zinc-200">{m.text}</span>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {/* Floating reaction animations */}
      <div className="pointer-events-none relative h-0 overflow-visible">
        <AnimatePresence>
          {bursts.map((p) => {
            const isHeartbreak = p.reaction === 'heartbreak';
            return (
              <motion.span
                key={p.key}
                initial={{ opacity: 1, y: 0, x: p.xOffset, scale: 0.8, rotate: 0 }}
                animate={
                  isHeartbreak
                    ? { opacity: [1, 1, 0], y: [-24, 18], scale: [1.2, 0.9], rotate: p.rotate }
                    : { opacity: [1, 1, 0], y: -95, scale: [0.9, 1.35, 1], rotate: p.rotate }
                }
                exit={{ opacity: 0 }}
                transition={{ duration: 0.95, ease: 'easeOut' }}
                className="absolute bottom-2 left-1/2 text-xl select-none"
              >
                {p.emoji}
              </motion.span>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Stadium Reaction Bar */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {REACTIONS.map((r) => (
          <motion.button
            key={r.id}
            type="button"
            whileTap={{ scale: 0.88 }}
            onClick={() => triggerReaction(r.id)}
            aria-label={r.label}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#1A1D21]/90 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-[#22C55E]/40 hover:bg-[#22262C]"
          >
            <span className="text-sm leading-none">{r.emoji}</span>
            <span className="tabular-nums text-[11px] text-zinc-400">
              {reactionCounts?.[r.id] || 0}
            </span>
          </motion.button>
        ))}
      </div>

      {error && (
        <p className="mt-2 rounded-xl bg-[#DC2626]/15 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      {/* Chat Input */}
      <form onSubmit={handleSend} className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={token ? 'Say something about the match...' : 'Sign in to chat...'}
          className="min-w-0 flex-1 rounded-full border border-white/[0.08] bg-[#1A1D21]/90 px-4 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#22C55E] focus:outline-none sm:text-sm"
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
