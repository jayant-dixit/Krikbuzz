import { Radio } from 'lucide-react';
import { calculateRunRate, formatOvers, getBallBadge, getTeamBadge } from '../utils/cricket.js';

export default function Scoreboard({ match, balls, connectionStatus, lastSeq }) {
  const recentBalls = balls.slice(0, 6).reverse();
  const isConnected = connectionStatus === 'connected';
  const teamA = getTeamBadge(match?.teamA);
  const teamB = getTeamBadge(match?.teamB);
  const latestBall = balls[0];

  return (
    <section className="overflow-hidden rounded-3xl border border-white/[0.06] bg-[#1A1D21] shadow-2xl">
      {/* Atmospheric Stadium Turf Header */}
      <div className="relative h-28 overflow-hidden bg-gradient-to-b from-[#2A3F1D] via-[#1B2B14] to-[#1A1D21] px-5 pt-4 sm:h-32">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 0%, rgba(255,255,255,0.35), transparent 45%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.25), transparent 45%)',
          }}
        />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-white shadow-sm">
              <Radio className="h-3 w-3 animate-pulse" />
              Live
            </span>
            <span className="text-xs font-medium text-white/80">
              {match ? `${teamA.code} vs ${teamB.code}` : 'Match Centre'}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold ${
                isConnected
                  ? 'bg-black/40 text-[#4ADE80]'
                  : 'bg-black/40 text-amber-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? 'bg-[#22C55E]' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {isConnected ? 'SYNCED' : connectionStatus.toUpperCase()}
            </span>
            <span className="rounded-full bg-black/40 px-2.5 py-0.5 font-mono text-zinc-300">
              #{lastSeq}
            </span>
          </div>
        </div>
      </div>

      {/* Overlapping Score Card */}
      <div className="-mt-10 relative px-4 pb-5 sm:px-6">
        <div className="rounded-2xl border border-white/[0.06] bg-[#16191D] p-4 shadow-xl sm:p-5">
          {match ? (
            <>
              <div className="flex justify-center">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 px-3 py-1 text-xs font-semibold text-[#4ADE80]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                  {match.currentInnings === 1 ? '1st Innings' : '2nd Innings'}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 items-center gap-2 text-center">
                {/* Team A */}
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br ${teamA.bg} text-xs font-extrabold text-white ring-2 ${teamA.ring}`}
                  >
                    {teamA.code}
                  </div>
                  <span className="text-xs font-medium text-zinc-300 sm:text-sm">
                    {match.teamA}
                  </span>
                </div>

                {/* Main Score */}
                <div>
                  <p className="tabular-nums text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                    {match.totalRuns} / {match.wickets}
                  </p>
                  <p className="mt-1 tabular-nums text-xs font-medium text-zinc-400">
                    {formatOvers(match.legalBalls)} Overs
                  </p>
                </div>

                {/* Team B */}
                <div className="flex flex-col items-center gap-1.5">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br ${teamB.bg} text-xs font-extrabold text-white ring-2 ${teamB.ring}`}
                  >
                    {teamB.code}
                  </div>
                  <span className="text-xs font-medium text-zinc-300 sm:text-sm">
                    {match.teamB}
                  </span>
                </div>
              </div>

              {/* CRR & Current Batter/Bowler Strip */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
                <span className="tabular-nums font-semibold text-[#4ADE80]">
                  CRR {calculateRunRate(match.totalRuns, match.legalBalls)}
                </span>
                {latestBall && (
                  <>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-300">
                      <span className="text-zinc-500">Bat:</span> {latestBall.batter}
                    </span>
                    <span className="text-zinc-600">•</span>
                    <span className="text-zinc-300">
                      <span className="text-zinc-500">Bowl:</span> {latestBall.bowler}
                    </span>
                  </>
                )}
              </div>

              {/* Recent Balls Inset Box */}
              <div className="mt-4 rounded-xl bg-[#22262C] px-4 py-3">
                <p className="mb-2.5 text-center text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                  Recent Balls
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {recentBalls.length === 0 ? (
                    <span className="text-xs text-zinc-500">Waiting for first delivery...</span>
                  ) : (
                    recentBalls.map((b) => {
                      const badge = getBallBadge(b);
                      return (
                        <span
                          key={b.seq}
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-full border text-xs font-bold tabular-nums ${badge.tone}`}
                        >
                          {badge.label}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="h-36 animate-pulse rounded-xl bg-[#22262C]" />
          )}
        </div>
      </div>
    </section>
  );
}
