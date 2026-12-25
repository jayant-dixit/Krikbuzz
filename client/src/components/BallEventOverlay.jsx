import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Sparkles } from 'lucide-react';
import { useMatchStore } from '../store/useMatchStore.js';

function WicketStumpsAnimation() {
  return (
    <div className="relative mx-auto flex h-28 w-44 items-center justify-center">
      <svg viewBox="0 0 180 120" className="h-full w-full overflow-visible">
        {/* Ground crease */}
        <line x1="25" y1="104" x2="155" y2="104" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />

        {/* Left Stump */}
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

        {/* Middle Stump (knocked back) */}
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

        {/* Right Stump */}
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

        {/* Left Bail flying */}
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

        {/* Right Bail flying */}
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

        {/* Impact flash */}
        <motion.circle
          cx="90"
          cy="68"
          r="14"
          fill="rgba(239, 68, 68, 0.45)"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.5, 0], opacity: [0, 1, 0] }}
          transition={{ delay: 0.2, duration: 0.35 }}
        />

        {/* Cricket Ball streaking in and hitting middle stump */}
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

export default function BallEventOverlay() {
  const highlight = useMatchStore((s) => s.latestHighlight);
  const clearHighlight = useMatchStore((s) => s.clearHighlight);

  useEffect(() => {
    if (!highlight) return;

    if (highlight.runs === 6 && !highlight.wicket) {
      confetti({
        particleCount: 55,
        spread: 75,
        origin: { y: 0.55 },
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

  const isWicket = Boolean(highlight?.wicket);

  return (
    <AnimatePresence>
      {highlight && (
        <motion.div
          key={highlight.seq}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.75, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: -12, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className={`glass-card w-full max-w-xs rounded-3xl p-6 text-center shadow-2xl ${
              isWicket
                ? 'border-[#EF4444]/40 bg-[#1F1416]/85'
                : 'border-[#F59E0B]/40 bg-[#1E1B12]/85'
            }`}
          >
            {isWicket ? (
              <>
                <WicketStumpsAnimation />
                <motion.span
                  initial={{ scale: 0.8 }}
                  animate={{ scale: [1, 1.08, 1] }}
                  transition={{ delay: 0.25, duration: 0.4 }}
                  className="mt-1 inline-block rounded-full bg-[#DC2626] px-4 py-1 text-xs font-extrabold uppercase tracking-widest text-white"
                >
                  OUT! Wicket
                </motion.span>
                <p className="mt-2.5 text-sm font-semibold text-white">
                  {highlight.batter} departs
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Bowled by {highlight.bowler}
                </p>
              </>
            ) : (
              <>
                <motion.div
                  initial={{ scale: 0.4, rotate: -15 }}
                  animate={{ scale: [0.4, 1.18, 1], rotate: [0, 6, 0] }}
                  transition={{ type: 'spring', stiffness: 340, damping: 14 }}
                  className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-4xl font-black text-[#111315] shadow-lg shadow-amber-500/30"
                >
                  6
                </motion.div>
                <div className="mt-3 flex items-center justify-center gap-1.5 text-amber-300">
                  <Sparkles className="h-4 w-4 animate-pulse" />
                  <span className="text-xs font-extrabold uppercase tracking-widest">
                    Maximum Six!
                  </span>
                  <Sparkles className="h-4 w-4 animate-pulse" />
                </div>
                <p className="mt-1.5 text-sm font-semibold text-white">
                  {highlight.batter} launches it!
                </p>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Off {highlight.bowler}
                </p>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
