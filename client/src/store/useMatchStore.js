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

function getOfflineMatch(matchId) {
  try {
    const raw = localStorage.getItem(`krikbuzz_offline_match_${matchId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveOfflineMatch(matchId, match) {
  if (!match) return;
  try {
    localStorage.setItem(`krikbuzz_offline_match_${matchId}`, JSON.stringify(match));
  } catch {
    // Ignore storage quota errors
  }
}

export const useMatchStore = create((set) => ({
  match: getOfflineMatch('demo'),
  balls: [],
  chatMessages: [],
  reactionCounts: { cheers: 0, popcorn: 0, poppers: 0, heartbreak: 0 },
  lastReactionEvent: null,
  leaderboard: [],
  commentaries: {},
  inningsSummary: null,
  voiceEnabled: false,
  wicketAlertsEnabled: false,
  commentaryLanguage: 'en',
  lastSeq: 0,
  connectionStatus: 'disconnected',
  latestHighlight: null,

  clearHighlight: () => set({ latestHighlight: null }),
  setWicketAlertsEnabled: (wicketAlertsEnabled) => set({ wicketAlertsEnabled }),
  setInningsSummary: (inningsSummary) => set({ inningsSummary }),

  initMatch: (matchId, matchData) => {
    saveOfflineMatch(matchId, matchData);
    set({
      match: matchData,
      lastSeq: getStoredSeq(matchId),
    });
  },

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

  setReactionCounts: (reactionCounts) => set({ reactionCounts }),

  applyReactionEvent: (reaction, counts) =>
    set({
      reactionCounts: counts,
      lastReactionEvent: { id: Date.now() + Math.random(), reaction },
    }),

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

      if (!event.replayed && ball.wicket && state.wicketAlertsEnabled && 'Notification' in window && Notification.permission === 'granted') {
        new Notification('WICKET! Krikbuzz Live', {
          body: `${ball.batter} dismissed by ${ball.bowler} (${match?.totalRuns ?? ''}/${match?.wickets ?? ''})`,
        });
      }

      if (match) saveOfflineMatch(matchId, match);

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

  applySyncBatch: (matchId, replayedBalls, match, syncLastSeq) =>
    set((state) => {
      const mergedMap = new Map();
      for (const b of state.balls) {
        mergedMap.set(b.seq, b);
      }
      for (const b of replayedBalls) {
        if (b && typeof b.seq === 'number') {
          mergedMap.set(b.seq, b);
        }
      }

      const nextBalls = Array.from(mergedMap.values())
        .sort((a, b) => b.seq - a.seq)
        .slice(0, 120);

      const maxBallSeq = nextBalls[0]?.seq || 0;
      const nextLastSeq = Math.max(state.lastSeq, syncLastSeq || 0, maxBallSeq);
      saveStoredSeq(matchId, nextLastSeq);

      return {
        match: match || state.match,
        balls: nextBalls,
        lastSeq: nextLastSeq,
      };
    }),
}));
