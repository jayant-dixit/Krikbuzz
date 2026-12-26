import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import { calculateRunRate, formatOvers, getBallBadge } from '../utils/cricket.js';
import { useMatchStore } from '../store/useMatchStore.js';
import TeamFlag from './TeamFlag.jsx';

function WicketStumpsAnimation() {
  return (
    <div className="relative mx-auto flex h-20 w-36 items-center justify-center">
      <svg viewBox="0 0 180 120" className="h-full w-full overflow-visible">
        <line x1="25" y1="104" x2="155" y2="104" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
        <motion.rect
          x="64"
          y="36"
          width="6"
          height="68"
          rx="2"
          fill="#E5E7EB"
          initial={{ rotate: 0 }}
          animate={{ rotate: -14, x: -5 }}
          transition={{ delay: 0.25, type: 'spring', stiffness: 260, damping: 14 }}
          style={{ transformOrigin: '67px 104px' }}
        />
        <motion.rect
          x="87"
          y="36"
          width="6"
          height="68"
          rx="2"
          fill="#F9FAFB"
          initial={{ rotate: 0 }}
          animate={{ rotate: 28, x: 10, y: 4 }}
          transition={{ delay: 0.22, type: 'spring', stiffness: 300, damping: 12 }}
          style={{ transformOrigin: '90px 104px' }}
        />
        <motion.rect
          x="110"
          y="36"
          width="6"
          height="68"
          rx="2"
          fill="#E5E7EB"
          initial={{ rotate: 0 }}
          animate={{ rotate: 12, x: 4 }}
          transition={{ delay: 0.26, type: 'spring', stiffness: 260, damping: 14 }}
          style={{ transformOrigin: '113px 104px' }}
        />
        <motion.rect
          x="65"
          y="31"
          width="22"
          height="4.5"
          rx="2"
          fill="#F59E0B"
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: -24, y: -28, rotate: -135, opacity: 0.9 }}
          transition={{ delay: 0.24, duration: 0.65, ease: 'easeOut' }}
        />
        <motion.rect
          x="93"
          y="31"
          width="22"
          height="4.5"
          rx="2"
          fill="#F59E0B"
          initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
          animate={{ x: 26, y: -34, rotate: 145, opacity: 0.9 }}
          transition={{ delay: 0.24, duration: 0.65, ease: 'easeOut' }}
        />
        <motion.circle
          cx="90"
          cy="68"
          r="14"
          fill="rgba(239, 68, 68, 0.45)"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.5, 0], opacity: [0, 1, 0] }}
          transition={{ delay: 0.2, duration: 0.35 }}
        />
        <motion.circle
          cx="90"
          cy="68"
          r="7.5"
          fill="#DC2626"
          stroke="#FCA5A5"
          strokeWidth="1.2"
          initial={{ x: -95, y: -8, scale: 0.7 }}
          animate={{ x: [-95, 0, 18], y: [-8, 0, 14], scale: [0.7, 1.05, 0.9] }}
          transition={{ duration: 0.45, times: [0, 0.5, 1], ease: 'easeOut' }}
        />
      </svg>
    </div>
  );
}

function BatBadge({ swingKey }) {
  return (
    <motion.span
      key={`bat-${swingKey}`}
      initial={{ rotate: 0 }}
      animate={{ rotate: [0, -38, 22, 0] }}
      transition={{ delay: 1.15, duration: 0.55, ease: 'easeInOut' }}
      title="Batting"
      className="absolute -bottom-1.5 -right-1.5 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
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
      className="absolute -bottom-1 -right-1 flex items-center justify-center drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.5" />
        <path d="M7 7C10 11 10 13 7 17M17 7C14 11 14 13 17 17" stroke="#FFFFFF" strokeWidth="1.3" fill="none" />
      </svg>
    </span>
  );
}

export default function Scoreboard({ match, balls, connectionStatus }) {
  const isConnected = connectionStatus === 'connected';
  const latestBall = balls[0];
  const highlight = useMatchStore((s) => s.latestHighlight);
  const clearHighlight = useMatchStore((s) => s.clearHighlight);

  const [displayOver, setDisplayOver] = useState(match?.currentOver ?? 0);
  const [displayInnings, setDisplayInnings] = useState(match?.currentInnings ?? 1);
  const [showNewOverBanner, setShowNewOverBanner] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!highlight) return;

    if (highlight.runs === 6 && !highlight.wicket) {
      confetti({
        particleCount: 55,
        spread: 75,
        origin: { y: 0.35 },
        colors: ['#F59E0B', '#FDE047', '#22C55E', '#FFFFFF'],
        disableForReducedMotion: true,
      });
    }

    const durationMs = highlight.wicket ? 2600 : 2300;
    const timer = setTimeout(() => {
      clearHighlight();
    }, durationMs);

    return () => clearTimeout(timer);
  }, [highlight, clearHighlight]);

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
    <section className="glass-card relative overflow-hidden rounded-3xl p-4 sm:p-5">
      {/* Inline Wicket / Six Animation inside the Scoreboard card */}
      <AnimatePresence>
        {highlight && (
          <motion.div
            key={`inline-${highlight.seq}`}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.25 }}
            className={`absolute inset-0 z-30 flex flex-col items-center justify-center rounded-3xl p-4 text-center backdrop-blur-md ${
              highlight.wicket ? 'bg-[#1F1214]/90' : 'bg-[#1D1910]/90'
            }`}
          >
            {highlight.wicket ? (
              <>
                <WicketStumpsAnimation />
                <span className="mt-1 inline-block rounded-full bg-[#DC2626] px-3.5 py-0.5 text-[11px] font-extrabold uppercase tracking-widest text-white">
                  OUT! Wicket
                </span>
                <p className="mt-1.5 text-sm font-semibold text-white">
                  {highlight.batter} b {highlight.bowler}
                </p>
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0.4, rotate: -15 }}
                  animate={{ scale: [0.4, 1.18, 1], rotate: [0, 6, 0] }}
                  transition={{ type: 'spring', stiffness: 340, damping: 14 }}
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-3xl font-black text-[#111315] shadow-lg shadow-amber-500/30"
                >
                  6
                </motion.div>
                <div className="mt-2.5 flex items-center gap-1.5 text-amber-300">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                  <span className="text-xs font-extrabold uppercase tracking-widest">
                    Maximum Six!
                  </span>
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <p className="mt-1 text-xs font-medium text-zinc-200">
                  {highlight.batter} off {highlight.bowler}
                </p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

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
