import { useAuthStore } from '../store/useAuthStore.js';

function getInitials(name = 'Fan') {
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function getRankStyle(rank) {
  if (rank === 1) {
    return {
      card: 'metallic-gold',
      rankText: 'text-amber-300',
      pointsText: 'text-amber-300',
      avatar: 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-300/40',
    };
  }
  if (rank === 2) {
    return {
      card: 'metallic-silver',
      rankText: 'text-slate-200',
      pointsText: 'text-slate-200',
      avatar: 'bg-slate-300/20 text-slate-100 ring-1 ring-slate-300/40',
    };
  }
  if (rank === 3) {
    return {
      card: 'metallic-bronze',
      rankText: 'text-orange-300',
      pointsText: 'text-orange-300',
      avatar: 'bg-orange-400/20 text-orange-200 ring-1 ring-orange-300/40',
    };
  }
  return {
    card: 'border border-white/[0.05] bg-[#16191D]/80',
    rankText: 'text-zinc-400',
    pointsText: 'text-zinc-300',
    avatar: 'bg-[#2A2E35] text-zinc-200',
  };
}

export default function LeaderboardPanel({ leaderboard }) {
  const currentUser = useAuthStore((s) => s.user);

  return (
    <section className="glass-card rounded-2xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Leaderboard</h3>
        <span className="text-[11px] text-zinc-400">{leaderboard.length} players</span>
      </div>

      {leaderboard.length === 0 ? (
        <div className="rounded-xl bg-[#22262C]/60 py-7 text-center text-xs text-zinc-400">
          No scored predictions yet. Lock an over prediction!
        </div>
      ) : (
        <ul className="space-y-2">
          {leaderboard.slice(0, 10).map((entry) => {
            const isSelf = currentUser && currentUser.id === entry.userId;
            const style = getRankStyle(entry.rank);
            return (
              <li
                key={entry.userId}
                className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm ${style.card}`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`w-5 text-xs font-extrabold tabular-nums ${style.rankText}`}>
                    #{entry.rank}
                  </span>
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${style.avatar}`}
                  >
                    {getInitials(entry.name)}
                  </div>
                  <span className="truncate font-medium text-zinc-100">{entry.name}</span>
                  {isSelf && (
                    <span className="rounded-full bg-[#22C55E] px-2 py-0.5 text-[10px] font-bold text-[#0B120E]">
                      You
                    </span>
                  )}
                </div>

                <span className={`shrink-0 text-xs font-bold tabular-nums ${style.pointsText}`}>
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
