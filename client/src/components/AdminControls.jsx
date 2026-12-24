import { useState } from 'react';
import { ShieldAlert, Zap } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AdminControls({ matchId = 'demo' }) {
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  if (!user || user.role !== 'admin') return null;

  async function triggerBall() {
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/simulate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Simulation failed');
      setMessage(`Simulated ball seq #${data.ball.seq}`);
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
          <ShieldAlert className="h-4 w-4" />
          Admin Match Controls
        </div>
        <button
          type="button"
          onClick={triggerBall}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 disabled:opacity-50"
        >
          <Zap className="h-3.5 w-3.5" />
          {loading ? 'Simulating...' : 'Simulate Next Ball'}
        </button>
      </div>
      {message && <p className="mt-2 text-xs text-amber-200">{message}</p>}
    </section>
  );
}
