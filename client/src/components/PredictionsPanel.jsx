import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const BUCKETS = [
  { id: '0-5', label: '0–5 Runs' },
  { id: '6-10', label: '6–10 Runs' },
  { id: '11+', label: '11+ Runs' },
];

export default function PredictionsPanel({ matchId = 'demo', match, onRequireAuth }) {
  const token = useAuthStore((s) => s.token);
  const nextOpenOver = match ? match.currentOver + 1 : 1;
  const innings = match ? match.currentInnings : 1;

  const [selectedBucket, setSelectedBucket] = useState('6-10');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  async function submitPrediction() {
    if (!token) {
      onRequireAuth?.();
      return;
    }

    setSubmitting(true);
    setStatusMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          innings,
          over: nextOpenOver,
          bucket: selectedBucket,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit prediction');
      setStatusMsg(`Locked ${selectedBucket} runs for Over ${nextOpenOver + 1}`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-[#1A1D21] p-5 shadow-xl">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-white">
          Your Prediction - Over {nextOpenOver + 1}
        </h3>
        <span className="rounded-full bg-[#22262C] px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
          Inn {innings}
        </span>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5">
        {BUCKETS.map((bucket) => {
          const active = selectedBucket === bucket.id;
          return (
            <button
              key={bucket.id}
              type="button"
              onClick={() => setSelectedBucket(bucket.id)}
              className={`flex items-center justify-between rounded-full border px-4 py-2.5 text-xs font-semibold transition ${
                bucket.id === '11+' ? 'col-span-2 justify-center gap-2' : ''
              } ${
                active
                  ? 'border-[#22C55E] bg-[#22C55E]/15 text-white'
                  : 'border-white/[0.08] bg-[#24282E] text-zinc-300 hover:border-white/20'
              }`}
            >
              <span>{bucket.label}</span>
              {active && <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={submitPrediction}
        disabled={submitting || !match}
        className="mt-3.5 w-full rounded-full bg-[#22C55E] py-2.5 text-xs font-bold text-[#0B120E] transition hover:bg-[#4ADE80] disabled:opacity-50"
      >
        {submitting ? 'Locking...' : token ? 'Lock Prediction' : 'Sign in to Predict'}
      </button>

      <p className="mt-2.5 text-center text-[11px] font-medium text-[#4ADE80]">
        Exact = +10 pts · Adjacent = +3 pts
      </p>

      {statusMsg && (
        <p className="mt-2.5 rounded-xl bg-[#22C55E]/15 px-3 py-2 text-center text-xs text-[#4ADE80]">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="mt-2.5 rounded-xl bg-[#DC2626]/15 px-3 py-2 text-center text-xs text-rose-300">
          {errorMsg}
        </p>
      )}
    </section>
  );
}
