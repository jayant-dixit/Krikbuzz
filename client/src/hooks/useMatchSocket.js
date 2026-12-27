import { useEffect, useRef } from 'react';
import { useMatchStore } from '../store/useMatchStore.js';
import { API_URL, WS_URL } from '../config/api.js';

export function useMatchSocket(matchId = 'demo') {
  const wsRef = useRef(null);
  const retryCountRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const unmountedRef = useRef(false);

  const initMatch = useMatchStore((s) => s.initMatch);
  const setConnectionStatus = useMatchStore((s) => s.setConnectionStatus);
  const applyBallEvent = useMatchStore((s) => s.applyBallEvent);
  const applySyncEvent = useMatchStore((s) => s.applySyncEvent);
  const applySyncBatch = useMatchStore((s) => s.applySyncBatch);
  const setChatMessages = useMatchStore((s) => s.setChatMessages);
  const appendChatMessage = useMatchStore((s) => s.appendChatMessage);
  const setLeaderboard = useMatchStore((s) => s.setLeaderboard);
  const setReactionCounts = useMatchStore((s) => s.setReactionCounts);
  const applyReactionEvent = useMatchStore((s) => s.applyReactionEvent);
  const applyCommentaryReady = useMatchStore((s) => s.applyCommentaryReady);
  const setInningsSummary = useMatchStore((s) => s.setInningsSummary);

  useEffect(() => {
    unmountedRef.current = false;

    async function bootstrapMatch() {
      try {
        const [matchesRes, chatRes, lbRes, reactRes] = await Promise.all([
          fetch(`${API_URL}/api/matches`),
          fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/chat`),
          fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/leaderboard`),
          fetch(`${API_URL}/api/matches/${encodeURIComponent(matchId)}/reactions`),
        ]);
        if (matchesRes.ok) {
          const data = await matchesRes.json();
          const found = data.matches?.find((m) => m.id === matchId);
          if (found) initMatch(matchId, found);
        }
        if (chatRes.ok) {
          const chatData = await chatRes.json();
          setChatMessages(chatData.messages || []);
        }
        if (lbRes.ok) {
          const lbData = await lbRes.json();
          setLeaderboard(lbData.leaderboard || []);
        }
        if (reactRes.ok) {
          const reactData = await reactRes.json();
          if (reactData.counts) setReactionCounts(reactData.counts);
        }
      } catch {
        // WebSocket sync will also hydrate match state
      }
    }

    function connect() {
      if (unmountedRef.current) return;

      const currentLastSeq = useMatchStore.getState().lastSeq || 0;
      setConnectionStatus(retryCountRef.current > 0 ? 'reconnecting' : 'connecting');

      const ws = new WebSocket(
        `${WS_URL}?matchId=${encodeURIComponent(matchId)}&since=${currentLastSeq}`
      );
      wsRef.current = ws;

      ws.onopen = () => {
        retryCountRef.current = 0;
        setConnectionStatus('connected');
      };

      const replayBuffer = [];
      let isSynced = false;

      ws.onmessage = (msg) => {
        try {
          const event = JSON.parse(msg.data);
          if (event.type === 'ball') {
            if (event.replayed && !isSynced) {
              replayBuffer.push(event.ball);
            } else {
              applyBallEvent(matchId, event);
            }
          } else if (event.type === 'sync') {
            isSynced = true;
            if (replayBuffer.length > 0) {
              applySyncBatch(matchId, replayBuffer, event.match, event.lastSeq);
              replayBuffer.length = 0;
            } else {
              applySyncEvent(event);
            }
          } else if (event.type === 'chat' && event.message) {
            appendChatMessage(event.message);
          } else if (event.type === 'leaderboard_update' && event.leaderboard) {
            setLeaderboard(event.leaderboard);
          } else if (event.type === 'reaction' && event.counts) {
            applyReactionEvent(event.reaction, event.counts);
          } else if (event.type === 'commentary_ready') {
            applyCommentaryReady(event);
          } else if (event.type === 'innings_summary') {
            setInningsSummary(event);
          }
        } catch {
          // Ignore malformed frames
        }
      };

      ws.onclose = () => {
        if (unmountedRef.current) return;
        setConnectionStatus('reconnecting');
        const delay = Math.min(1000 * 2 ** retryCountRef.current, 15000);
        retryCountRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    bootstrapMatch().then(connect);

    return () => {
      unmountedRef.current = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
      setConnectionStatus('disconnected');
    };
  }, [
    matchId,
    initMatch,
    setConnectionStatus,
    applyBallEvent,
    applySyncEvent,
    applySyncBatch,
    setChatMessages,
    appendChatMessage,
    setLeaderboard,
    setReactionCounts,
    applyReactionEvent,
    applyCommentaryReady,
    setInningsSummary,
  ]);
}
