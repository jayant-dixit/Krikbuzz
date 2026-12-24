import { create } from 'zustand';

function getStoredSeq(matchId) {
  try {
    const val = localStorage.getItem(`krikbuzz_last_seq_${matchId}`);
    const parsed = Number(val);
    return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveStoredSeq(matchId, seq) {
  try {
    localStorage.setItem(`krikbuzz_last_seq_${matchId}`, String(seq));
  } catch {
    // Ignore storage quota errors
  }
}

export const useMatchStore = create((set) => ({
  match: null,
  balls: [],
  lastSeq: 0,
  connectionStatus: 'disconnected',

  initMatch: (matchId, matchData) =>
    set({
      match: matchData,
      lastSeq: getStoredSeq(matchId),
    }),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

  applyBallEvent: (matchId, event) =>
    set((state) => {
      const { ball, match, seq } = event;
      if (!ball || seq <= state.lastSeq) {
        return match ? { match } : state;
      }

      const exists = state.balls.some((b) => b.seq === seq);
      const nextBalls = exists ? state.balls : [ball, ...state.balls].slice(0, 120);
      saveStoredSeq(matchId, seq);

      return {
        match: match || state.match,
        balls: nextBalls,
        lastSeq: seq,
      };
    }),

  applySyncEvent: (event) =>
    set((state) => ({
      match: event.match || state.match,
      lastSeq: Math.max(state.lastSeq, event.lastSeq || 0),
    })),
}));
