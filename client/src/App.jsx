import { useState } from 'react';
import { Bell, LogOut, MessageSquare, Radio, Sparkles, Target, Trophy, User } from 'lucide-react';
import { useMatchSocket } from './hooks/useMatchSocket.js';
import { useMatchStore } from './store/useMatchStore.js';
import { useAuthStore } from './store/useAuthStore.js';
import Scoreboard from './components/Scoreboard.jsx';
import BallFeed from './components/BallFeed.jsx';
import PredictionsPanel from './components/PredictionsPanel.jsx';
import LeaderboardPanel from './components/LeaderboardPanel.jsx';
import ChatPanel from './components/ChatPanel.jsx';
import AuthModal from './components/AuthModal.jsx';
import VoiceControls from './components/VoiceControls.jsx';
import AskMatchPanel from './components/AskMatchPanel.jsx';
import AdminControls from './components/AdminControls.jsx';
import ReactionOverlay from './components/ReactionOverlay.jsx';

const MOBILE_TABS = [
  { id: 'match', label: 'Match', icon: Radio },
  { id: 'predict', label: 'Predict', icon: Target },
  { id: 'ask', label: 'AI Ask', icon: Sparkles },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'league', label: 'League', icon: Trophy },
];

export default function App() {
  useMatchSocket('demo');
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('match');

  const match = useMatchStore((s) => s.match);
  const balls = useMatchStore((s) => s.balls);
  const chatMessages = useMatchStore((s) => s.chatMessages);
  const leaderboard = useMatchStore((s) => s.leaderboard);
  const lastSeq = useMatchStore((s) => s.lastSeq);
  const connectionStatus = useMatchStore((s) => s.connectionStatus);
  const wicketAlertsEnabled = useMatchStore((s) => s.wicketAlertsEnabled);
  const setWicketAlertsEnabled = useMatchStore((s) => s.setWicketAlertsEnabled);
  const inningsSummary = useMatchStore((s) => s.inningsSummary);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  async function toggleWicketAlerts() {
    if (!('Notification' in window)) return;
    if (wicketAlertsEnabled) {
      setWicketAlertsEnabled(false);
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      setWicketAlertsEnabled(true);
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#0E1012] pb-24 text-[#F3F4F6] lg:pb-10">
      {/* Falling horizon light + angled stadium rays from top */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-x-0 top-0 h-[380px]"
          style={{
            background:
              'radial-gradient(ellipse 85% 65% at 50% -10%, rgba(52, 211, 153, 0.24), rgba(16, 185, 129, 0.08) 48%, transparent 82%)',
          }}
        />
        {/* Falling light rays */}
        <div
          className="absolute -top-24 left-1/2 h-[460px] w-[140%] -translate-x-1/2 opacity-55"
          style={{
            background:
              'repeating-conic-gradient(from 165deg at 50% 0%, rgba(110, 231, 183, 0.14) 0deg 4deg, transparent 4deg 14deg)',
            maskImage: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)',
          }}
        />
        <div className="absolute top-1/3 -right-24 h-80 w-80 rounded-full bg-sky-500/[0.06] blur-[120px]" />
      </div>

      {/* Transparent Top App Bar */}
      <header className="relative z-30 bg-transparent">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#4ADE80]">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-white sm:text-base">
                Krikbuzz Live
              </h1>
              <p className="hidden text-[11px] text-zinc-400 sm:block">
                Every Ball. Every Moment. Live.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleWicketAlerts}
              aria-pressed={wicketAlertsEnabled}
              aria-label="Toggle wicket alerts"
              title="Wicket Push Alerts"
              className={`rounded-full p-1.5 transition ${
                wicketAlertsEnabled
                  ? 'bg-[#22C55E] text-[#0B120E]'
                  : 'border border-white/[0.08] bg-[#1A1D21] text-zinc-300 hover:text-white'
              }`}
            >
              <Bell className="h-3.5 w-3.5" />
            </button>
            <VoiceControls />
            {user ? (
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-[#1A1D21] px-3 py-1.5 text-xs font-medium text-zinc-200">
                  <User className="h-3.5 w-3.5 text-[#4ADE80]" />
                  <span className="hidden sm:inline">{user.name}</span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  className="rounded-full border border-white/[0.08] bg-[#1A1D21] p-1.5 text-zinc-400 hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-full bg-[#22C55E] px-4 py-1.5 text-xs font-bold text-[#0B120E] transition hover:bg-[#4ADE80]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 pt-2">
        <div className="sticky top-3 z-20">
          <Scoreboard
            match={match}
            balls={balls}
            connectionStatus={connectionStatus}
            lastSeq={lastSeq}
          />
        </div>

        <AdminControls matchId="demo" />

        {inningsSummary && (
          <section className="glass-card rounded-2xl border-[#22C55E]/30 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4ADE80]">
              Innings {inningsSummary.innings} AI Highlights
            </h3>
            <ul className="mt-2 space-y-1 text-xs text-zinc-200">
              {inningsSummary.highlights.map((h, i) => (
                <li key={i}>• {h}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Desktop 2-column sports dashboard */}
        <div className="hidden grid-cols-12 gap-5 lg:grid">
          <div className="col-span-7 space-y-5">
            <BallFeed balls={balls} />
            <AskMatchPanel matchId="demo" />
          </div>
          <div className="col-span-5 space-y-5">
            <PredictionsPanel
              matchId="demo"
              match={match}
              onRequireAuth={() => setAuthOpen(true)}
            />
            <LeaderboardPanel leaderboard={leaderboard} />
            <ChatPanel
              matchId="demo"
              messages={chatMessages}
              onRequireAuth={() => setAuthOpen(true)}
            />
          </div>
        </div>

        {/* Mobile single-panel view */}
        <div className="space-y-4 lg:hidden">
          {mobileTab === 'match' && <BallFeed balls={balls} />}
          {mobileTab === 'predict' && (
            <PredictionsPanel
              matchId="demo"
              match={match}
              onRequireAuth={() => setAuthOpen(true)}
            />
          )}
          {mobileTab === 'ask' && <AskMatchPanel matchId="demo" />}
          {mobileTab === 'chat' && (
            <ChatPanel
              matchId="demo"
              messages={chatMessages}
              onRequireAuth={() => setAuthOpen(true)}
            />
          )}
          {mobileTab === 'league' && <LeaderboardPanel leaderboard={leaderboard} />}
        </div>
      </main>

      {/* Floating curved mobile bottom navigation */}
      <nav
        aria-label="Mobile match sections"
        className="glass-card fixed inset-x-4 bottom-4 z-30 mx-auto max-w-md rounded-3xl px-2 py-1 shadow-2xl lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {MOBILE_TABS.map(({ id, label, icon: Icon }) => {
            const active = mobileTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setMobileTab(id)}
                className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition ${
                  active
                    ? 'bg-[#22C55E]/15 text-[#22C55E]'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            );
          })}
        </div>
      </nav>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
      <ReactionOverlay />
    </div>
  );
}
