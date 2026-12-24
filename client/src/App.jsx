import { Trophy } from 'lucide-react';
import { useMatchSocket } from './hooks/useMatchSocket.js';
import { useMatchStore } from './store/useMatchStore.js';
import Scoreboard from './components/Scoreboard.jsx';
import BallFeed from './components/BallFeed.jsx';

export default function App() {
  useMatchSocket('demo');

  const match = useMatchStore((s) => s.match);
  const balls = useMatchStore((s) => s.balls);
  const lastSeq = useMatchStore((s) => s.lastSeq);
  const connectionStatus = useMatchStore((s) => s.connectionStatus);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">Krikbuzz Live</h1>
              <p className="text-xs text-slate-400">Every Ball. Every Moment. Live.</p>
            </div>
          </div>
          <span className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1 text-xs text-slate-300">
            Match: demo
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-5 px-4 py-6">
        <Scoreboard
          match={match}
          balls={balls}
          connectionStatus={connectionStatus}
          lastSeq={lastSeq}
        />
        <BallFeed balls={balls} />
      </main>
    </div>
  );
}
