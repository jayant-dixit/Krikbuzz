import { prisma } from '../config/prisma.js';
import { calculateRunRate, formatOvers } from '../simulator/cricketEngine.js';
import { formatGroundedAnswer } from './aiProvider.js';

export const INSUFFICIENT_DATA_MESSAGE =
  "I don't have enough match data to answer that question accurately.";

export async function gatherVerifiedMatchFacts(matchId) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match) return null;

  const balls = await prisma.ball.findMany({
    where: { matchId, innings: match.currentInnings },
    orderBy: { seq: 'desc' },
  });

  const latestBall = balls[0] || null;

  const batterScores = new Map();
  for (const b of balls) {
    batterScores.set(b.batter, (batterScores.get(b.batter) || 0) + b.runs);
  }

  let topScorer = null;
  for (const [batter, runs] of batterScores.entries()) {
    if (!topScorer || runs > topScorer.runs) {
      topScorer = { batter, runs };
    }
  }

  const prevOverNumber = match.currentOver - 1;
  let previousOverRuns = null;
  if (prevOverNumber >= 0) {
    const prevBalls = balls.filter((b) => b.overNumber === prevOverNumber);
    if (prevBalls.length > 0) {
      previousOverRuns = prevBalls.reduce((sum, b) => sum + b.runs + b.extras, 0);
    }
  }

  return {
    matchId: match.id,
    teams: `${match.teamA} vs ${match.teamB}`,
    battingTeam: match.currentInnings === 1 ? match.teamA : match.teamB,
    currentInnings: match.currentInnings,
    totalRuns: match.totalRuns,
    wickets: match.wickets,
    overs: formatOvers(match.legalBalls),
    runRate: calculateRunRate(match.totalRuns, match.legalBalls),
    ballsBowledInInnings: balls.length,
    currentBatter: latestBall?.batter || null,
    currentBowler: latestBall?.bowler || null,
    topScorer,
    previousOverNumber: prevOverNumber >= 0 ? prevOverNumber : null,
    previousOverRuns,
  };
}

export async function answerMatchQuestion(matchId, question) {
  const facts = await gatherVerifiedMatchFacts(matchId);
  if (!facts) return null;

  const q = question.toLowerCase();

  if (facts.ballsBowledInInnings === 0) {
    if (q.includes('score') && !q.includes('top scorer')) {
      return `The current score is ${facts.totalRuns}/${facts.wickets} in ${facts.overs} overs (${facts.battingTeam}).`;
    }
    return INSUFFICIENT_DATA_MESSAGE;
  }

  // Deterministic grounded answers for core factual match questions
  let deterministicAnswer = null;

  if (q.includes('top scorer') || q.includes('highest') || q.includes('most runs')) {
    deterministicAnswer = facts.topScorer
      ? `The current top scorer is ${facts.topScorer.batter} with ${facts.topScorer.runs} runs.`
      : INSUFFICIENT_DATA_MESSAGE;
  } else if (q.includes('currently batting') || q.includes('on strike') || q.includes('batting now')) {
    deterministicAnswer = facts.currentBatter
      ? `${facts.currentBatter} is currently batting against ${facts.currentBowler}.`
      : INSUFFICIENT_DATA_MESSAGE;
  } else if (q.includes('run rate') || q.includes('crr')) {
    deterministicAnswer = `The current run rate is ${facts.runRate} runs per over.`;
  } else if (q.includes('wicket')) {
    deterministicAnswer = `${facts.wickets} wicket${facts.wickets === 1 ? ' has' : 's have'} fallen so far in innings ${facts.currentInnings}.`;
  } else if (q.includes('previous over') || q.includes('last over')) {
    deterministicAnswer =
      facts.previousOverRuns !== null
        ? `${facts.previousOverRuns} runs were scored in the previous over (Over ${facts.previousOverNumber + 1}).`
        : INSUFFICIENT_DATA_MESSAGE;
  } else if (q.includes('score') || q.includes('total') || q.includes('overs')) {
    deterministicAnswer = `${facts.battingTeam} are ${facts.totalRuns}/${facts.wickets} in ${facts.overs} overs (CRR: ${facts.runRate}).`;
  } else {
    // Unsupported / out-of-scope question must refuse rather than fabricate
    return INSUFFICIENT_DATA_MESSAGE;
  }

  if (deterministicAnswer === INSUFFICIENT_DATA_MESSAGE) {
    return INSUFFICIENT_DATA_MESSAGE;
  }

  const aiFormatted = await formatGroundedAnswer({ question, facts });
  return aiFormatted || deterministicAnswer;
}

/**
 * G2: Generate 3 grounded innings highlights from stored Ball data when an innings ends.
 */
export async function generateInningsHighlights(matchId, innings) {
  const balls = await prisma.ball.findMany({
    where: { matchId, innings },
    orderBy: { seq: 'asc' },
  });

  if (balls.length === 0) return [];

  const totalRuns = balls.reduce((s, b) => s + b.runs + b.extras, 0);
  const wickets = balls.filter((b) => b.wicket).length;
  const sixes = balls.filter((b) => b.runs === 6).length;
  const fours = balls.filter((b) => b.runs === 4).length;

  const batterMap = new Map();
  for (const b of balls) {
    batterMap.set(b.batter, (batterMap.get(b.batter) || 0) + b.runs);
  }
  let topScorer = { batter: 'N/A', runs: 0 };
  for (const [batter, runs] of batterMap.entries()) {
    if (runs > topScorer.runs) topScorer = { batter, runs };
  }

  return [
    `Innings ${innings} closed at ${totalRuns}/${wickets} across ${balls.length} deliveries.`,
    `Top scorer: ${topScorer.batter} with ${topScorer.runs} runs.`,
    `Boundary count: ${fours} fours and ${sixes} sixes.`,
  ];
}
