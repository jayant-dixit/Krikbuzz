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
  if (ball.wicket) {
    return { label: 'W', tone: 'bg-[#DC2626] text-white border-[#EF4444]/40' };
  }
  if (ball.extraType === 'WD') {
    return { label: 'WD', tone: 'bg-[#2C3036] text-amber-300 border-white/10' };
  }
  if (ball.extraType === 'NB') {
    return { label: 'NB', tone: 'bg-[#2C3036] text-amber-300 border-white/10' };
  }
  if (ball.extraType === 'B' || ball.extraType === 'LB') {
    return { label: `${ball.extras}${ball.extraType}`, tone: 'bg-[#2C3036] text-sky-300 border-white/10' };
  }
  if (ball.runs === 6) {
    return { label: '6', tone: 'bg-[#F59E0B] text-[#111315] border-amber-400/50' };
  }
  if (ball.runs === 4) {
    return { label: '4', tone: 'bg-[#22C55E]/20 text-[#4ADE80] border-[#22C55E]/40' };
  }
  return { label: String(ball.runs), tone: 'bg-[#2C3036] text-zinc-200 border-white/10' };
}

export function getTeamBadge(teamName = '') {
  const key = teamName.trim().toLowerCase();
  if (key.includes('india')) {
    return { code: 'IND', bg: 'from-sky-600 to-blue-800', ring: 'ring-sky-400/30' };
  }
  if (key.includes('australia')) {
    return { code: 'AUS', bg: 'from-amber-500 to-yellow-700', ring: 'ring-amber-400/30' };
  }
  if (key.includes('england')) {
    return { code: 'ENG', bg: 'from-rose-600 to-blue-900', ring: 'ring-rose-400/30' };
  }
  if (key.includes('new zealand')) {
    return { code: 'NZL', bg: 'from-zinc-700 to-zinc-900', ring: 'ring-zinc-400/30' };
  }
  return {
    code: teamName.slice(0, 3).toUpperCase() || 'TM',
    bg: 'from-emerald-600 to-teal-800',
    ring: 'ring-emerald-400/30',
  };
}
