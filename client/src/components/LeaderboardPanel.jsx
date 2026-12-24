import { Award } from 'lucide-react';

export default function LeaderboardPanel({ leaderboard }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-300">
          <Award className="h-4 w-4 text-amber-400" />
          Live Leaderboard
        </h3>
        <span className="text-xs text-slate-500">{leaderboard.length} fans</span>
      </div>

      {leaderboard.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-800 py-6 text-center text-xs text-slate-400">
          No scored predictions yet. Lock a prediction for the next over!
        </p>
      ) : (
        <ul className="space-y-2">
          {leaderboard.slice(0, 10).map((entry) => (
            <li
              key={entry.userId}
              className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-sm"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-bold text-slate-200">
                  {entry.rank}
                </span>
                <span className="font-medium text-slate-100">{entry.name}</span>
              </div>
              <span className="font-mono font-bold text-emerald-400">{entry.points} pts</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
