import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { calculateRunRate, formatOvers, getBallBadge } from '../utils/cricket.js';
import TeamFlag from './TeamFlag.jsx';

function BatBadge({ swingKey }) {
  return (
    <motion.span
      key={`bat-${swingKey}`}
      initial={{ rotate: 0 }}
      animate={{ rotate: [0, -38, 22, 0] }}
      transition={{ delay: 1.15, duration: 0.55, ease: 'easeInOut' }}
      title="Batting"
      className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[#1A1D21] shadow-lg"
    >
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
        <path
          d="M17.5 3.5L20.5 6.5L10.5 16.5L7.5 13.5L17.5 3.5Z"
          fill="#EAB308"
          stroke="#FEF08A"
          strokeWidth="1.2"
        />
        <path d="M7.5 13.5L4 17L7 20L10.5 16.5" fill="#92400E" />
      </svg>
    </motion.span>
  );
}

function BallBadge() {
  return (
    <span
      title="Bowling"
      className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-[#1A1D21] shadow-lg"
    >
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.5" />
        <path d="M7 7C10 11 10 13 7 17M17 7C14 11 14 13 17 17" stroke="#FFFFFF" strokeWidth="1.3" fill="none" />
      </svg>
    </span>
  );
}

export default function Scoreboard({ match, balls, connectionStatus }) {
  const isConnected = connectionStatus === 'connected';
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
        .slice(-6)
    : [];

  const emptySlotsCount = Math.max(0, 6 - currentOverBalls.length);

  return (
    <section className="glass-card rounded-3xl p-4 sm:p-5">
      {match ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#22C55E]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#4ADE80]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? 'bg-[#22C55E]' : 'bg-amber-400 animate-pulse'
                }`}
              />
              {match.currentInnings === 1 ? '1st Innings' : '2nd Innings'}
            </span>
            <span className="tabular-nums text-[11px] font-semibold text-[#4ADE80]">
              CRR {calculateRunRate(match.totalRuns, match.legalBalls)}
            </span>
          </div>

          <div className="relative mt-3 grid grid-cols-3 items-center gap-2 text-center">
            {/* Animated thrown ball from bowling flag to batting flag */}
            {latestBall && (
              <motion.div
                key={`throw-${latestBall.seq}`}
                aria-hidden="true"
                initial={{
                  left: match.currentInnings === 1 ? '82%' : '18%',
                  top: '22%',
                  scale: 0.7,
                  opacity: 0,
                }}
                animate={{
                  left:
                    match.currentInnings === 1
                      ? ['82%', '50%', '18%']
                      : ['18%', '50%', '82%'],
                  top: ['22%', '-10%', '24%'],
                  scale: [0.85, 1.3, 0.95],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.5, ease: 'easeInOut' }}
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
              >
                <span className="block h-4 w-4 rounded-full border border-rose-200 bg-[#DC2626] shadow-[0_0_14px_rgba(220,38,38,0.95)]" />
              </motion.div>
            )}

            {/* Team A */}
            <div className="flex flex-col items-center gap-1">
              <div className="relative">
                <TeamFlag teamName={match.teamA} className="h-11 w-11" />
                {match.currentInnings === 1 ? (
                  <BatBadge swingKey={latestBall?.seq || 0} />
                ) : (
                  <BallBadge />
                )}
              </div>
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
              <div className="relative">
                <TeamFlag teamName={match.teamB} className="h-11 w-11" />
                {match.currentInnings === 2 ? (
                  <BatBadge swingKey={latestBall?.seq || 0} />
                ) : (
                  <BallBadge />
                )}
              </div>
              <span className="text-[11px] font-medium text-zinc-300 sm:text-xs">
                {match.teamB}
              </span>
            </div>
          </div>

          {latestBall && (
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-3 text-[11px] text-zinc-300">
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
    </section>
  );
}
