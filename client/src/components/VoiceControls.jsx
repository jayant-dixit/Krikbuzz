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
    <div className="flex items-center gap-1.5">
      <select
        aria-label="Commentary language"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="rounded-full border border-white/[0.08] bg-[#1A1D21] px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 focus:border-[#22C55E] focus:outline-none"
      >
        <option value="en">EN</option>
        <option value="hi">HI</option>
        <option value="hinglish">HING</option>
      </select>

      <button
        type="button"
        onClick={toggleVoice}
        aria-pressed={voiceEnabled}
        aria-label={voiceEnabled ? 'Mute voice commentary' : 'Enable voice commentary'}
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold transition ${
          voiceEnabled
            ? 'bg-[#22C55E] text-[#0B120E]'
            : 'border border-white/[0.08] bg-[#1A1D21] text-zinc-300 hover:border-white/20'
        }`}
      >
        {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
        <span className="hidden sm:inline">{voiceEnabled ? 'Voice On' : 'Voice'}</span>
      </button>
    </div>
  );
}
