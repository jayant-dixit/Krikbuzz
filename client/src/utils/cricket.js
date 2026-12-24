export function formatOvers(legalBalls = 0) {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calculateRunRate(totalRuns = 0, legalBalls = 0) {
  if (legalBalls <= 0) return '0.00';
  return ((totalRuns * 6) / legalBalls).toFixed(2);
}

export function getBallBadge(ball) {
  if (ball.wicket) return { label: 'W', tone: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
  if (ball.extraType === 'WD') return { label: 'WD', tone: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
  if (ball.extraType === 'NB') return { label: 'NB', tone: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
  if (ball.extraType === 'B' || ball.extraType === 'LB') {
    return { label: `${ball.extras}${ball.extraType}`, tone: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
  }
  if (ball.runs === 6) return { label: '6', tone: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50' };
  if (ball.runs === 4) return { label: '4', tone: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' };
  return { label: String(ball.runs), tone: 'bg-slate-800 text-slate-200 border-slate-700' };
}
