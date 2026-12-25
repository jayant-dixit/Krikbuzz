import { getBallBadge } from '../utils/cricket.js';
import { useMatchStore } from '../store/useMatchStore.js';

export default function BallFeed({ balls }) {
  const commentaries = useMatchStore((s) => s.commentaries);
  const language = useMatchStore((s) => s.commentaryLanguage);

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-[#1A1D21] p-5 shadow-xl">
      <div className="mb-3.5 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Ball-by-Ball Commentary</h3>
        <span className="text-xs text-zinc-400 tabular-nums">{balls.length} balls</span>
      </div>

      {balls.length === 0 ? (
        <div className="rounded-xl bg-[#22262C]/60 py-10 text-center text-xs text-zinc-400">
          Waiting for live deliveries from the simulator...
        </div>
      ) : (
        <ul className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
          {balls.map((ball) => {
            const badge = getBallBadge(ball);
            const aiEntry = commentaries[`${ball.seq}:${language}`];
            const displayCommentary =
              aiEntry?.text ||
              ball.commentary ||
              `${ball.bowler} to ${ball.batter}, ${ball.runs} run(s)`;

            return (
              <li
                key={ball.seq}
                className="flex items-start gap-3 rounded-xl bg-[#16191D] p-3.5 border border-white/[0.04]"
              >
                <span
                  className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold tabular-nums ${badge.tone}`}
                >
                  {badge.label}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="font-mono font-semibold text-zinc-300">
                      Ov {ball.overNumber}.{ball.ballNumber} · Inn {ball.innings}
                    </span>
                    <span className="font-mono text-zinc-500">#{ball.seq}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-100">
                    {displayCommentary}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
