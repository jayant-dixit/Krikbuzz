import { useAuthStore } from '../store/useAuthStore.js';

function getInitials(name = 'Fan') {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function LeaderboardPanel({ leaderboard }) {
  const currentUser = useAuthStore((s) => s.user);

  return (
    <section className="rounded-2xl border border-white/[0.06] bg-[#1A1D21] p-5 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Leaderboard</h3>
        <span className="text-[11px] text-zinc-400">{leaderboard.length} players</span>
      </div>

      {leaderboard.length === 0 ? (
        <div className="rounded-xl bg-[#22262C]/60 py-7 text-center text-xs text-zinc-400">
          No scored predictions yet. Lock an over prediction!
        </div>
      ) : (
        <ul className="divide-y divide-white/[0.05]">
          {leaderboard.slice(0, 10).map((entry) => {
            const isSelf = currentUser && currentUser.id === entry.userId;
            return (
              <li
                key={entry.userId}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`w-5 text-xs font-bold tabular-nums ${
                      isSelf ? 'text-[#F59E0B]' : 'text-zinc-400'
                    }`}
                  >
                    {entry.rank}
                  </span>
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2A2E35] text-[10px] font-bold text-zinc-200">
                    {getInitials(entry.name)}
                  </div>
                  <span className="truncate font-medium text-zinc-100">{entry.name}</span>
                  {isSelf && (
                    <span className="rounded-full bg-[#22C55E] px-2 py-0.5 text-[10px] font-bold text-[#0B120E]">
                      You
                    </span>
                  )}
                </div>

                <span
                  className={`shrink-0 font-semibold tabular-nums text-xs ${
                    isSelf ? 'text-[#F59E0B]' : 'text-zinc-300'
                  }`}
                >
                  {entry.points.toLocaleString()} pts
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
