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
  chatMessages: [],
  leaderboard: [],
  commentaries: {},
  voiceEnabled: false,
  commentaryLanguage: 'en',
  lastSeq: 0,
  connectionStatus: 'disconnected',
  latestHighlight: null,

  clearHighlight: () => set({ latestHighlight: null }),

  initMatch: (matchId, matchData) =>
    set({
      match: matchData,
      lastSeq: getStoredSeq(matchId),
    }),

  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),

  setVoiceEnabled: (voiceEnabled) => set({ voiceEnabled }),
  setCommentaryLanguage: (commentaryLanguage) => set({ commentaryLanguage }),

  applyCommentaryReady: (event) =>
    set((state) => ({
      commentaries: {
        ...state.commentaries,
        [`${event.ballSeq}:${event.language}`]: {
          ballSeq: event.ballSeq,
          language: event.language,
          text: event.text,
          audioUrl: event.audioUrl,
          status: event.status,
        },
      },
    })),

  setChatMessages: (chatMessages) => set({ chatMessages }),

  appendChatMessage: (message) =>
    set((state) => {
      if (state.chatMessages.some((m) => m.id === message.id)) return state;
      return { chatMessages: [...state.chatMessages, message].slice(-80) };
    }),

  setLeaderboard: (leaderboard) => set({ leaderboard }),

  applyBallEvent: (matchId, event) =>
    set((state) => {
      const { ball, match, seq } = event;
      if (!ball || seq <= state.lastSeq) {
        return match ? { match } : state;
      }

      const exists = state.balls.some((b) => b.seq === seq);
      const nextBalls = exists ? state.balls : [ball, ...state.balls].slice(0, 120);
      saveStoredSeq(matchId, seq);

      const shouldHighlight =
        !event.replayed && (ball.wicket || ball.runs === 6);

      return {
        match: match || state.match,
        balls: nextBalls,
        lastSeq: seq,
        ...(shouldHighlight ? { latestHighlight: ball } : {}),
      };
    }),

  applySyncEvent: (event) =>
    set((state) => ({
      match: event.match || state.match,
      lastSeq: Math.max(state.lastSeq, event.lastSeq || 0),
    })),
}));
