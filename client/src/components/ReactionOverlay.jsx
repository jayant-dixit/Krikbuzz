import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useMatchStore } from '../store/useMatchStore.js';

export default function ReactionOverlay() {
  const lastReactionEvent = useMatchStore((s) => s.lastReactionEvent);
  const [active, setActive] = useState(null);

  useEffect(() => {
    if (!lastReactionEvent) return;
    const { id, reaction } = lastReactionEvent;

    if (reaction === 'poppers') {
      confetti({
        particleCount: 65,
        spread: 85,
        origin: { y: 0.7 },
        colors: ['#22C55E', '#F59E0B', '#38BDF8', '#F43F5E', '#FDE047'],
        disableForReducedMotion: true,
      });
      return;
    }

    const popcornItems =
      reaction === 'popcorn'
        ? Array.from({ length: 18 }).map((_, i) => ({
            key: `${id}-pop-${i}`,
            left: `${8 + ((i * 84) / 17) + (Math.random() * 6 - 3)}%`,
            peakY: -(260 + Math.random() * 260),
            driftX: Math.random() * 100 - 50,
            rotate: Math.random() * 360 - 180,
            delay: Math.random() * 0.25,
          }))
        : [];

    setActive({ id, reaction, popcornItems });

    const timer = setTimeout(() => {
      setActive((curr) => (curr?.id === id ? null : curr));
    }, 1600);

    return () => clearTimeout(timer);
  }, [lastReactionEvent]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <AnimatePresence>
        {/* Full-screen Popcorn Throw */}
        {active?.reaction === 'popcorn' &&
          active.popcornItems.map((item) => (
            <motion.span
              key={item.key}
              initial={{ opacity: 0, y: 40, x: 0, scale: 0.6, rotate: 0 }}
              animate={{
                opacity: [0, 1, 1, 0],
                y: [40, item.peakY, item.peakY + 140],
                x: [0, item.driftX * 0.6, item.driftX],
                scale: [0.6, 1.35, 1],
                rotate: item.rotate,
              }}
              exit={{ opacity: 0 }}
              transition={{
                duration: 1.35,
                delay: item.delay,
                times: [0, 0.55, 1],
                ease: 'easeOut',
              }}
              style={{ left: item.left }}
              className="absolute bottom-8 text-3xl select-none sm:text-4xl"
            >
              🍿
            </motion.span>
          ))}

        {/* Full-screen Big Heart Appear & Break */}
        {active?.reaction === 'heartbreak' && (
          <motion.div
            key={`hb-${active.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex h-full w-full items-center justify-center"
          >
            <div className="relative flex items-center justify-center">
              {/* Left half of heart */}
              <motion.svg
                viewBox="0 0 100 100"
                className="h-32 w-32 drop-shadow-[0_0_28px_rgba(239,68,68,0.65)] sm:h-40 sm:w-40"
                initial={{ scale: 0.4, x: 0, rotate: 0 }}
                animate={{
                  scale: [0.4, 1.15, 1],
                  x: [0, 0, -24],
                  y: [0, 0, 16],
                  rotate: [0, 0, -18],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.4, times: [0, 0.35, 0.75, 1], ease: 'easeOut' }}
              >
                <defs>
                  <clipPath id="heart-left">
                    <path d="M0,0 H50 L44,35 L54,55 L46,75 L50,100 H0 Z" />
                  </clipPath>
                </defs>
                <path
                  clipPath="url(#heart-left)"
                  d="M50 88 C20 68 6 48 6 30 C6 16 17 6 30 6 C39 6 46 11 50 18 C54 11 61 6 70 6 C83 6 94 16 94 30 C94 48 80 68 50 88 Z"
                  fill="#EF4444"
                />
              </motion.svg>

              {/* Right half of heart */}
              <motion.svg
                viewBox="0 0 100 100"
                className="absolute h-32 w-32 drop-shadow-[0_0_28px_rgba(239,68,68,0.65)] sm:h-40 sm:w-40"
                initial={{ scale: 0.4, x: 0, rotate: 0 }}
                animate={{
                  scale: [0.4, 1.15, 1],
                  x: [0, 0, 24],
                  y: [0, 0, 16],
                  rotate: [0, 0, 18],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.4, times: [0, 0.35, 0.75, 1], ease: 'easeOut' }}
              >
                <defs>
                  <clipPath id="heart-right">
                    <path d="M50,0 H100 V100 H50 L46,75 L54,55 L44,35 Z" />
                  </clipPath>
                </defs>
                <path
                  clipPath="url(#heart-right)"
                  d="M50 88 C20 68 6 48 6 30 C6 16 17 6 30 6 C39 6 46 11 50 18 C54 11 61 6 70 6 C83 6 94 16 94 30 C94 48 80 68 50 88 Z"
                  fill="#DC2626"
                />
              </motion.svg>
            </div>
          </motion.div>
        )}

        {/* Full-screen Two Beer Bottles Clinking Cheers */}
        {active?.reaction === 'cheers' && (
          <motion.div
            key={`cheers-${active.id}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex h-full w-full items-center justify-center"
          >
            <div className="relative flex items-center justify-center">
              {/* Left Beer Bottle */}
              <motion.span
                initial={{ x: -120, rotate: -25, scale: 0.7, opacity: 0 }}
                animate={{
                  x: [-120, -14, -22],
                  rotate: [-25, 18, 10],
                  scale: [0.7, 1.2, 1.1],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.35, times: [0, 0.45, 0.8, 1], ease: 'easeOut' }}
                className="text-6xl select-none drop-shadow-[0_0_24px_rgba(245,158,11,0.6)] sm:text-7xl"
              >
                🍺
              </motion.span>

              {/* Clink Spark */}
              <motion.span
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.5, 0], opacity: [0, 1, 0] }}
                transition={{ delay: 0.45, duration: 0.55 }}
                className="absolute -top-6 text-4xl select-none"
              >
                ✨
              </motion.span>

              {/* Right Beer Bottle */}
              <motion.span
                initial={{ x: 120, rotate: 25, scale: 0.7, opacity: 0 }}
                animate={{
                  x: [120, 14, 22],
                  rotate: [25, -18, -10],
                  scale: [0.7, 1.2, 1.1],
                  opacity: [0, 1, 1, 0],
                }}
                transition={{ duration: 1.35, times: [0, 0.45, 0.8, 1], ease: 'easeOut' }}
                className="text-6xl select-none drop-shadow-[0_0_24px_rgba(245,158,11,0.6)] sm:text-7xl"
              >
                🍺
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
