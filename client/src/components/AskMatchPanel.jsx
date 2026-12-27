import { useState } from 'react';
import { Mic, Send, Sparkles, Volume2 } from 'lucide-react';
import { API_URL } from '../config/api.js';

const QUICK_QUESTIONS = [
  'What is the current score?',
  'Who is the top scorer?',
  'Who is currently batting?',
  'What is the current run rate?',
];

export default function AskMatchPanel({ matchId = 'demo' }) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [listening, setListening] = useState(false);

  async function ask(qText) {
    const trimmed = qText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to get answer');
      setAnswer(data.answer);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleMic() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError('Voice input is not supported in this browser. Please type your question.');
      return;
    }
    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    setListening(true);
    recognition.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setQuestion(transcript);
      ask(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  }

  return (
    <section className="glass-card rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="h-4 w-4 text-[#22C55E]" />
          Ask the Match
        </h3>
        <span className="rounded-full bg-[#22262C] px-2.5 py-0.5 text-[11px] text-zinc-400">
          Verified Facts
        </span>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        {QUICK_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              setQuestion(q);
              ask(q);
            }}
            className="rounded-full border border-white/[0.08] bg-[#24282E] px-3 py-1 text-[11px] text-zinc-300 transition hover:border-[#22C55E]/50 hover:text-white"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(question);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, top scorer, run rate..."
          className="min-w-0 flex-1 rounded-full border border-white/[0.08] bg-[#24282E] px-4 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#22C55E] focus:outline-none sm:text-sm"
        />
        <button
          type="button"
          onClick={handleMic}
          aria-label="Voice question"
          className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${
            listening
              ? 'border-[#22C55E] bg-[#22C55E]/20 text-[#4ADE80]'
              : 'border-white/[0.08] bg-[#24282E] text-zinc-300 hover:text-white'
          }`}
        >
          <Mic className="h-4 w-4" />
        </button>
        <button
          type="submit"
          disabled={loading}
          aria-label="Ask match AI"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#22C55E] text-[#0B120E] transition hover:bg-[#4ADE80] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>

      {loading && <p className="mt-3 text-xs text-zinc-400">Checking live match facts...</p>}
      {error && (
        <p className="mt-3 rounded-xl bg-[#DC2626]/15 px-3 py-2 text-xs text-rose-300">{error}</p>
      )}
      {answer && !loading && (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-[#22C55E]/25 bg-[#22C55E]/10 p-3.5 text-xs leading-relaxed text-zinc-100 sm:text-sm">
          <span>{answer}</span>
          {'speechSynthesis' in window && (
            <button
              type="button"
              aria-label="Speak answer"
              onClick={() => {
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
              }}
              className="shrink-0 rounded-full p-1 text-[#4ADE80] hover:bg-[#22C55E]/20"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
