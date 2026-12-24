import { useEffect, useRef } from 'react';
import { useMatchStore } from '../store/useMatchStore.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:5000/ws';

export function useMatchSocket(matchId = 'demo') {
  const wsRef = useRef(null);
  const retryCountRef = useRef(0);
  const reconnectTimerRef = useRef(null);
  const unmountedRef = useRef(false);

  const initMatch = useMatchStore((s) => s.initMatch);
  const setConnectionStatus = useMatchStore((s) => s.setConnectionStatus);
  const applyBallEvent = useMatchStore((s) => s.applyBallEvent);
  const applySyncEvent = useMatchStore((s) => s.applySyncEvent);

  useEffect(() => {
    unmountedRef.current = false;

    async function bootstrapMatch() {
      try {
        const res = await fetch(`${API_URL}/api/matches`);
        if (res.ok) {
          const data = await res.json();
          const found = data.matches?.find((m) => m.id === matchId);
          if (found) initMatch(matchId, found);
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

      ws.onmessage = (msg) => {
        try {
          const event = JSON.parse(msg.data);
          if (event.type === 'ball') {
            applyBallEvent(matchId, event);
          } else if (event.type === 'sync') {
            applySyncEvent(event);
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
  }, [matchId, initMatch, setConnectionStatus, applyBallEvent, applySyncEvent]);
}
