import { AnimatePresence, motion } from 'framer-motion';
import { getBallBadge } from '../utils/cricket.js';
import { useMatchStore } from '../store/useMatchStore.js';

export default function BallFeed({ balls }) {
  const commentaries = useMatchStore((s) => s.commentaries);
  const language = useMatchStore((s) => s.commentaryLanguage);

  const latestBall = balls[0] || null;
  const badge = latestBall ? getBallBadge(latestBall) : null;
  const aiEntry = latestBall ? commentaries[`${latestBall.seq}:${language}`] : null;
  const displayCommentary = latestBall
    ? aiEntry?.text ||
      latestBall.commentary ||
      `${latestBall.bowler} to ${latestBall.batter}, ${latestBall.runs} run(s)`
    : null;

  return (
    <section className="metallic-card rounded-2xl p-5">
      <div className="relative z-10 mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-emerald-100">Latest Commentary</h3>
        {latestBall && (
          <span className="font-mono text-[11px] text-emerald-200/75 tabular-nums">
            Ov {latestBall.overNumber}.{latestBall.ballNumber} · #{latestBall.seq}
          </span>
        )}
      </div>

      {!latestBall ? (
        <div className="relative z-10 rounded-xl border border-emerald-200/10 bg-[#0F1413] py-8 text-center text-xs text-zinc-400">
          Waiting for live deliveries from the simulator...
        </div>
      ) : (
        <div className="relative z-10 overflow-hidden rounded-xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={latestBall.seq}
              initial={{ opacity: 0, x: 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -36 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="flex items-start gap-3.5 rounded-xl border border-emerald-200/10 bg-[#0F1413] p-4"
            >
              <span
                className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold tabular-nums ${badge.tone}`}
              >
                {badge.label}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-400">
                  <span className="font-semibold text-zinc-200">
                    {latestBall.bowler} to {latestBall.batter}
                  </span>
                  <span>•</span>
                  <span>Innings {latestBall.innings}</span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-100">
                  {displayCommentary}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
