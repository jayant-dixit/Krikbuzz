import { Radio } from 'lucide-react';
import { calculateRunRate, formatOvers, getBallBadge, getTeamBadge } from '../utils/cricket.js';
import TeamFlag from './TeamFlag.jsx';

export default function Scoreboard({ match, balls, connectionStatus, lastSeq }) {
  const isConnected = connectionStatus === 'connected';
  const teamA = getTeamBadge(match?.teamA);
  const teamB = getTeamBadge(match?.teamB);
  const latestBall = balls[0];

  // Show only deliveries from the current over & innings, left-to-right, resetting on each new over
  const currentOverBalls = match
    ? balls
        .filter(
          (b) =>
            b.innings === match.currentInnings &&
            b.overNumber === match.currentOver
        )
        .sort((a, b) => a.seq - b.seq)
    : [];

  const emptySlotsCount = Math.max(
    0,
    6 - currentOverBalls.filter((b) => b.isLegal).length
  );

  return (
    <section className="overflow-hidden rounded-3xl border border-white/[0.06] bg-[#1A1D21] shadow-2xl">
      {/* Compact Atmospheric Turf Header */}
      <div className="relative h-16 overflow-hidden bg-gradient-to-b from-[#2A3F1D] via-[#1B2B14] to-[#1A1D21] px-4 pt-3 sm:h-20 sm:px-5">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 0%, rgba(255,255,255,0.35), transparent 45%), radial-gradient(circle at 80% 0%, rgba(255,255,255,0.25), transparent 45%)',
          }}
        />
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#DC2626] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white">
              <Radio className="h-2.5 w-2.5 animate-pulse" />
              Live
            </span>
            <span className="text-xs font-medium text-white/85">
              {match ? `${teamA.code} vs ${teamB.code}` : 'Match Centre'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[10px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2 py-0.5 font-semibold ${
                isConnected ? 'text-[#4ADE80]' : 'text-amber-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? 'bg-[#22C55E]' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {isConnected ? 'SYNCED' : connectionStatus.toUpperCase()}
            </span>
            <span className="rounded-full bg-black/40 px-2 py-0.5 font-mono text-zinc-300">
              #{lastSeq}
            </span>
          </div>
        </div>
      </div>

      {/* Compact Overlapping Score Card */}
      <div className="-mt-6 relative px-3.5 pb-3.5 sm:px-5 sm:pb-4">
        <div className="glass-card rounded-2xl p-3.5 sm:p-4">
          {match ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4ADE80]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                  {match.currentInnings === 1 ? '1st Innings' : '2nd Innings'}
                </span>
                <span className="tabular-nums text-[11px] font-semibold text-[#4ADE80]">
                  CRR {calculateRunRate(match.totalRuns, match.legalBalls)}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-3 items-center gap-2 text-center">
                {/* Team A */}
                <div className="flex flex-col items-center gap-1">
                  <TeamFlag teamName={match.teamA} className="h-10 w-10" />
                  <span className="text-[11px] font-medium text-zinc-300 sm:text-xs">
                    {match.teamA}
                  </span>
                </div>

                {/* Main Score */}
                <div>
                  <p className="tabular-nums text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
                    {match.totalRuns} / {match.wickets}
                  </p>
                  <p className="mt-0.5 tabular-nums text-[11px] font-medium text-zinc-400">
                    {formatOvers(match.legalBalls)} Overs
                  </p>
                </div>

                {/* Team B */}
                <div className="flex flex-col items-center gap-1">
                  <TeamFlag teamName={match.teamB} className="h-10 w-10" />
                  <span className="text-[11px] font-medium text-zinc-300 sm:text-xs">
                    {match.teamB}
                  </span>
                </div>
              </div>

              {latestBall && (
                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 text-[11px] text-zinc-300">
                  <span>
                    <span className="text-zinc-500">Bat:</span> {latestBall.batter}
                  </span>
                  <span className="text-zinc-600">•</span>
                  <span>
                    <span className="text-zinc-500">Bowl:</span> {latestBall.bowler}
                  </span>
                </div>
              )}

              {/* Current Over 6-Ball Progress Strip */}
              <div className="glass-inset mt-3 flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5">
                <span className="shrink-0 text-[11px] font-medium text-zinc-400">
                  Over {match.currentOver + 1}
                </span>
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {currentOverBalls.map((b) => {
                    const badge = getBallBadge(b);
                    return (
                      <span
                        key={b.seq}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums ${badge.tone}`}
                      >
                        {badge.label}
                      </span>
                    );
                  })}
                  {Array.from({ length: emptySlotsCount }).map((_, idx) => (
                    <span
                      key={`empty-${idx}`}
                      aria-hidden="true"
                      className="inline-flex h-7 w-7 rounded-full border border-dashed border-white/15 bg-white/[0.02]"
                    />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="h-28 animate-pulse rounded-xl bg-[#22262C]" />
          )}
        </div>
      </div>
    </section>
  );
}
