const BATTERS = [
  'R. Sharma',
  'S. Gill',
  'V. Kohli',
  'S. Yadav',
  'H. Pandya',
  'R. Jadeja',
  'KL Rahul',
  'J. Bumrah',
];

const BOWLERS = [
  'M. Starc',
  'P. Cummins',
  'J. Hazlewood',
  'A. Zampa',
  'G. Maxwell',
  'M. Marsh',
];

export const MAX_OVERS = 20;
export const MAX_WICKETS = 10;

export function formatOvers(legalBalls) {
  const overs = Math.floor(legalBalls / 6);
  const balls = legalBalls % 6;
  return `${overs}.${balls}`;
}

export function calculateRunRate(totalRuns, legalBalls) {
  if (legalBalls <= 0) return '0.00';
  return ((totalRuns * 6) / legalBalls).toFixed(2);
}

/**
 * Generate a realistic cricket delivery outcome.
 */
export function generateDeliveryOutcome(random = Math.random()) {
  if (random < 0.30) {
    return { runs: 0, extras: 0, extraType: null, isLegal: true, wicket: false };
  }
  if (random < 0.62) {
    return { runs: 1, extras: 0, extraType: null, isLegal: true, wicket: false };
  }
  if (random < 0.74) {
    return { runs: 2, extras: 0, extraType: null, isLegal: true, wicket: false };
  }
  if (random < 0.76) {
    return { runs: 3, extras: 0, extraType: null, isLegal: true, wicket: false };
  }
  if (random < 0.87) {
    return { runs: 4, extras: 0, extraType: null, isLegal: true, wicket: false };
  }
  if (random < 0.92) {
    return { runs: 6, extras: 0, extraType: null, isLegal: true, wicket: false };
  }
  if (random < 0.955) {
    return { runs: 0, extras: 0, extraType: null, isLegal: true, wicket: true };
  }
  if (random < 0.975) {
    return { runs: 0, extras: 1, extraType: 'WD', isLegal: false, wicket: false };
  }
  if (random < 0.988) {
    return { runs: 1, extras: 1, extraType: 'NB', isLegal: false, wicket: false };
  }
  if (random < 0.994) {
    return { runs: 0, extras: 1, extraType: 'B', isLegal: true, wicket: false };
  }
  return { runs: 0, extras: 1, extraType: 'LB', isLegal: true, wicket: false };
}

export function buildShortCommentary(ball) {
  if (ball.wicket) {
    return `OUT! ${ball.bowler} strikes, ${ball.batter} has to walk back.`;
  }
  if (ball.extraType === 'WD') {
    return `Wide ball down the leg side by ${ball.bowler}.`;
  }
  if (ball.extraType === 'NB') {
    return `No-ball! ${ball.bowler} oversteps, ${ball.runs + ball.extras} runs added.`;
  }
  if (ball.extraType === 'B') {
    return `Bye taken! ${ball.batter} misses, they sneak ${ball.extras} run.`;
  }
  if (ball.extraType === 'LB') {
    return `Leg bye off the pads, ${ball.extras} run added.`;
  }
  if (ball.runs === 6) {
    return `MAXIMUM! ${ball.batter} launches ${ball.bowler} over the ropes for SIX!`;
  }
  if (ball.runs === 4) {
    return `FOUR! Crisp boundary by ${ball.batter} off ${ball.bowler}.`;
  }
  if (ball.runs === 0) {
    return `Dot ball. Tight line from ${ball.bowler} to ${ball.batter}.`;
  }
  return `${ball.runs} run${ball.runs > 1 ? 's' : ''} taken by ${ball.batter}.`;
}

export function pickPlayers(legalBalls, wickets) {
  const batterIndex = Math.min(wickets, BATTERS.length - 1);
  const overIndex = Math.floor(legalBalls / 6);
  const bowlerIndex = overIndex % BOWLERS.length;
  return {
    batter: BATTERS[batterIndex],
    bowler: BOWLERS[bowlerIndex],
  };
}
