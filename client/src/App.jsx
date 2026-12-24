import { useState } from 'react';
import { Bot, LogOut, MessageSquare, Radio, Target, Trophy, User } from 'lucide-react';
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

const MOBILE_TABS = [
  { id: 'feed', label: 'Feed', icon: Radio },
  { id: 'predict', label: 'Predict', icon: Target },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'ask', label: 'Ask AI', icon: Bot },
];

export default function App() {
  useMatchSocket('demo');
  const [authOpen, setAuthOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('feed');

  const match = useMatchStore((s) => s.match);
  const balls = useMatchStore((s) => s.balls);
  const chatMessages = useMatchStore((s) => s.chatMessages);
  const leaderboard = useMatchStore((s) => s.leaderboard);
  const lastSeq = useMatchStore((s) => s.lastSeq);
  const connectionStatus = useMatchStore((s) => s.connectionStatus);

  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <div className="min-h-screen bg-slate-950 pb-20 text-slate-50 lg:pb-8">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">Krikbuzz Live</h1>
              <p className="text-xs text-slate-400">Every Ball. Every Moment. Live.</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <VoiceControls />
            {user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs text-slate-200">
                  <User className="h-3.5 w-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">{user.name}</span>
                </span>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  className="rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
        <Scoreboard
          match={match}
          balls={balls}
          connectionStatus={connectionStatus}
          lastSeq={lastSeq}
        />

        <AdminControls matchId="demo" />

        {/* Desktop 2-column dashboard */}
        <div className="hidden grid-cols-3 gap-5 lg:grid">
          <div className="space-y-5 lg:col-span-2">
            <AskMatchPanel matchId="demo" />
            <BallFeed balls={balls} />
          </div>
          <div className="space-y-5">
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
        <div className="space-y-5 lg:hidden">
          {mobileTab === 'feed' && <BallFeed balls={balls} />}
          {mobileTab === 'predict' && (
            <>
              <PredictionsPanel
                matchId="demo"
                match={match}
                onRequireAuth={() => setAuthOpen(true)}
              />
              <LeaderboardPanel leaderboard={leaderboard} />
            </>
          )}
          {mobileTab === 'chat' && (
            <ChatPanel
              matchId="demo"
              messages={chatMessages}
              onRequireAuth={() => setAuthOpen(true)}
            />
          )}
          {mobileTab === 'ask' && <AskMatchPanel matchId="demo" />}
        </div>
      </main>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Mobile match sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur lg:hidden"
      >
        <div className="grid grid-cols-4">
          {MOBILE_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                mobileTab === id ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>
      </nav>

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />
    </div>
  );
}
