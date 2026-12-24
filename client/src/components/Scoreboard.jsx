import { Activity, Radio, Wifi, WifiOff } from 'lucide-react';
import { calculateRunRate, formatOvers, getBallBadge } from '../utils/cricket.js';

export default function Scoreboard({ match, balls, connectionStatus, lastSeq }) {
  const recentBalls = balls.slice(0, 6).reverse();
  const isConnected = connectionStatus === 'connected';

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-400">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            LIVE
          </span>
          <h2 className="text-lg font-bold text-white">
            {match ? `${match.teamA} vs ${match.teamB}` : 'Loading match...'}
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="rounded-md bg-slate-800 px-2.5 py-1 font-mono text-slate-300">
            seq #{lastSeq}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${
              isConnected
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {isConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connectionStatus}
          </span>
        </div>
      </div>

      {match ? (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Innings {match.currentInnings} · {match.currentInnings === 1 ? match.teamA : match.teamB}
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight text-white">
              {match.totalRuns}/{match.wickets}
            </p>
          </div>

          <div className="flex items-center gap-6 text-sm">
            <div>
              <p className="text-xs text-slate-400">Overs</p>
              <p className="font-mono text-lg font-semibold text-slate-100">
                {formatOvers(match.legalBalls)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">CRR</p>
              <p className="font-mono text-lg font-semibold text-emerald-400">
                {calculateRunRate(match.totalRuns, match.legalBalls)}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:items-end">
            <p className="mb-1.5 flex items-center gap-1 text-xs text-slate-400">
              <Activity className="h-3.5 w-3.5 text-emerald-400" />
              Recent Balls
            </p>
            <div className="flex flex-wrap gap-1.5">
              {recentBalls.length === 0 ? (
                <span className="text-xs text-slate-500">Waiting for delivery...</span>
              ) : (
                recentBalls.map((b) => {
                  const badge = getBallBadge(b);
                  return (
                    <span
                      key={b.seq}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold ${badge.tone}`}
                    >
                      {badge.label}
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 h-20 animate-pulse rounded-xl bg-slate-800/60" />
      )}
    </section>
  );
}
