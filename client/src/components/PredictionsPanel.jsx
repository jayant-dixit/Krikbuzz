import { useState } from 'react';
import { Target } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const BUCKETS = ['0-5', '6-10', '11+'];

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
      setStatusMsg(`Locked in ${selectedBucket} runs for Over ${nextOpenOver + 1}!`);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
          <Target className="h-4 w-4 text-emerald-400" />
          Over Prediction
        </h3>
        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
          Inn {innings} · Over {nextOpenOver + 1}
        </span>
      </div>

      <p className="mt-2 text-xs text-slate-400">
        Predict runs in the upcoming over. Exact = 10 pts, Adjacent = 3 pts.
      </p>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {BUCKETS.map((bucket) => (
          <button
            key={bucket}
            type="button"
            onClick={() => setSelectedBucket(bucket)}
            className={`rounded-xl border py-2.5 text-sm font-bold transition ${
              selectedBucket === bucket
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600'
            }`}
          >
            {bucket}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={submitPrediction}
        disabled={submitting || !match}
        className="mt-3 w-full rounded-xl bg-emerald-500 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
      >
        {submitting ? 'Submitting...' : token ? 'Lock Prediction' : 'Sign in to Predict'}
      </button>

      {statusMsg && (
        <p className="mt-2 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs text-emerald-300">
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p className="mt-2 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs text-rose-300">
          {errorMsg}
        </p>
      )}
    </section>
  );
}
