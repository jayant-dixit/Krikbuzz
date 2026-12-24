import { useEffect, useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useMatchStore } from '../store/useMatchStore.js';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function VoiceControls() {
  const voiceEnabled = useMatchStore((s) => s.voiceEnabled);
  const setVoiceEnabled = useMatchStore((s) => s.setVoiceEnabled);
  const language = useMatchStore((s) => s.commentaryLanguage);
  const setLanguage = useMatchStore((s) => s.setCommentaryLanguage);
  const commentaries = useMatchStore((s) => s.commentaries);
  const lastSeq = useMatchStore((s) => s.lastSeq);

  const lastPlayedSeqRef = useRef(0);
  const audioQueueRef = useRef([]);
  const isPlayingRef = useRef(false);

  function playNext() {
    if (isPlayingRef.current || audioQueueRef.current.length === 0) return;
    const item = audioQueueRef.current.shift();
    isPlayingRef.current = true;

    if (item.audioUrl) {
      const fullUrl = item.audioUrl.startsWith('http')
        ? item.audioUrl
        : `${API_URL}${item.audioUrl}`;
      const audio = new Audio(fullUrl);
      audio.onended = () => {
        isPlayingRef.current = false;
        playNext();
      };
      audio.onerror = () => {
        isPlayingRef.current = false;
        playNext();
      };
      audio.play().catch(() => {
        isPlayingRef.current = false;
      });
    } else if ('speechSynthesis' in window && item.text) {
      const utter = new SpeechSynthesisUtterance(item.text);
      utter.lang = item.language === 'hi' ? 'hi-IN' : 'en-IN';
      utter.onend = () => {
        isPlayingRef.current = false;
        playNext();
      };
      utter.onerror = () => {
        isPlayingRef.current = false;
        playNext();
      };
      window.speechSynthesis.speak(utter);
    } else {
      isPlayingRef.current = false;
    }
  }

  useEffect(() => {
    if (!voiceEnabled || !lastSeq) return;
    if (lastSeq <= lastPlayedSeqRef.current) return;

    const entry = commentaries[`${lastSeq}:${language}`];
    if (!entry) return;

    lastPlayedSeqRef.current = lastSeq;
    audioQueueRef.current.push(entry);
    playNext();
  }, [voiceEnabled, lastSeq, language, commentaries]);

  function toggleVoice() {
    const next = !voiceEnabled;
    if (!next && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      audioQueueRef.current = [];
      isPlayingRef.current = false;
    }
    setVoiceEnabled(next);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Commentary language"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
      >
        <option value="en">English</option>
        <option value="hi">Hindi</option>
        <option value="hinglish">Hinglish</option>
      </select>

      <button
        type="button"
        onClick={toggleVoice}
        aria-pressed={voiceEnabled}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          voiceEnabled
            ? 'bg-emerald-500 text-slate-950'
            : 'border border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600'
        }`}
      >
        {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        {voiceEnabled ? 'Voice On' : 'Voice Off'}
      </button>
    </div>
  );
}
