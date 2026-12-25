import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Radio } from 'lucide-react';
import { calculateRunRate, formatOvers, getBallBadge, getTeamBadge } from '../utils/cricket.js';
import TeamFlag from './TeamFlag.jsx';

export default function Scoreboard({ match, balls, connectionStatus, lastSeq }) {
  const isConnected = connectionStatus === 'connected';
  const teamA = getTeamBadge(match?.teamA);
  const teamB = getTeamBadge(match?.teamB);
  const latestBall = balls[0];

  const [displayOver, setDisplayOver] = useState(match?.currentOver ?? 0);
  const [displayInnings, setDisplayInnings] = useState(match?.currentInnings ?? 1);
  const [showNewOverBanner, setShowNewOverBanner] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!match) return;

    if (!initializedRef.current) {
      initializedRef.current = true;
      setDisplayOver(match.currentOver);
      setDisplayInnings(match.currentInnings);
      return;
    }

    if (match.currentOver !== displayOver || match.currentInnings !== displayInnings) {
      // Wait 1.6s so user sees the 6th ball score before switching overs
      const holdTimer = setTimeout(() => {
        setDisplayOver(match.currentOver);
        setDisplayInnings(match.currentInnings);
        setShowNewOverBanner(true);

        const bannerTimer = setTimeout(() => {
          setShowNewOverBanner(false);
        }, 900);

        return () => clearTimeout(bannerTimer);
      }, 1600);

      return () => clearTimeout(holdTimer);
    }
  }, [match, displayOver, displayInnings]);

  const currentOverBalls = match
    ? balls
        .filter((b) => b.innings === displayInnings && b.overNumber === displayOver)
        .sort((a, b) => a.seq - b.seq)
    : [];

  const legalCount = currentOverBalls.filter((b) => b.isLegal).length;
  const emptySlotsCount = Math.max(0, 6 - legalCount);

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

              {/* Current Over 6-Ball Progress Strip with Over Transition */}
              <div className="glass-inset mt-3 min-h-[46px] overflow-hidden rounded-xl px-3.5 py-2">
                <AnimatePresence mode="wait">
                  {showNewOverBanner ? (
                    <motion.div
                      key={`banner-${displayOver}`}
                      initial={{ opacity: 0, scale: 0.9, x: 40 }}
                      animate={{ opacity: 1, scale: 1, x: 0 }}
                      exit={{ opacity: 0, x: -60 }}
                      transition={{ duration: 0.35, ease: 'easeOut' }}
                      className="flex h-7 items-center justify-center gap-2 text-xs font-bold tracking-wide text-[#4ADE80]"
                    >
                      <span className="h-2 w-2 rounded-full bg-[#22C55E] animate-ping" />
                      Over {displayOver + 1} Starting...
                    </motion.div>
                  ) : (
                    <motion.div
                      key={`strip-${displayOver}`}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, ease: 'easeOut' }}
                      className="flex items-center justify-between gap-3"
                    >
                      <motion.span
                        layout
                        className="shrink-0 text-[11px] font-semibold text-zinc-300"
                      >
                        Over {displayOver + 1}
                      </motion.span>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {currentOverBalls.map((b) => {
                          const badge = getBallBadge(b);
                          const isLatest = b.seq === latestBall?.seq;
                          return (
                            <motion.span
                              key={b.seq}
                              initial={{ scale: 0.5, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums ${badge.tone} ${
                                isLatest ? 'ring-2 ring-white/50 shadow-sm' : ''
                              }`}
                            >
                              {badge.label}
                            </motion.span>
                          );
                        })}
                        {Array.from({ length: emptySlotsCount }).map((_, idx) => {
                          const isNextActive = idx === 0;
                          return (
                            <span
                              key={`empty-${idx}`}
                              aria-label={isNextActive ? 'Current delivery' : undefined}
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-full border transition ${
                                isNextActive
                                  ? 'border-[#22C55E] bg-[#22C55E]/15 shadow-[0_0_10px_rgba(34,197,94,0.35)] animate-pulse'
                                  : 'border-dashed border-white/15 bg-white/[0.02]'
                              }`}
                            >
                              {isNextActive && (
                                <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
                              )}
                            </span>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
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
