import { getBallBadge } from '../utils/cricket.js';
import { useMatchStore } from '../store/useMatchStore.js';

export default function BallFeed({ balls }) {
  const commentaries = useMatchStore((s) => s.commentaries);
  const language = useMatchStore((s) => s.commentaryLanguage);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-xl">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Ball-by-Ball Feed
        </h3>
        <span className="text-xs text-slate-500">{balls.length} deliveries</span>
      </div>

      {balls.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-sm text-slate-400">
          Waiting for live deliveries from the simulator...
        </div>
      ) : (
        <ul className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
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
                className="flex items-start gap-3 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3"
              >
                <span
                  className={`mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${badge.tone}`}
                >
                  {badge.label}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                    <span className="font-mono font-semibold text-slate-300">
                      Ov {ball.overNumber}.{ball.ballNumber} · Inn {ball.innings}
                    </span>
                    <span className="font-mono text-slate-500">seq #{ball.seq}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-100">{displayCommentary}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
