import { useState } from 'react';
import { LogIn, UserPlus, X } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore.js';

export default function AuthModal({ isOpen, onClose }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('fan@example.com');
  const [password, setPassword] = useState('password123');

  const { login, signup, loading, error, clearError } = useAuthStore();

  if (!isOpen) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    const ok =
      mode === 'login'
        ? await login(email, password)
        : await signup(name, email, password);
    if (ok) onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-white/[0.08] bg-[#1A1D21] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
          <h2 className="text-base font-bold text-white">
            {mode === 'login' ? 'Sign In to Krikbuzz Live' : 'Create Fan Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close auth modal"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-[#24282E] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex gap-1.5 rounded-full bg-[#121417] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              clearError();
            }}
            className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
              mode === 'login' ? 'bg-[#22C55E] text-[#0B120E]' : 'text-zinc-400'
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('signup');
              clearError();
              setEmail('');
              setPassword('');
            }}
            className={`flex-1 rounded-full py-2 text-xs font-semibold transition ${
              mode === 'signup' ? 'bg-[#22C55E] text-[#0B120E]' : 'text-zinc-400'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-medium text-zinc-300">Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Virat Fan"
                className="mt-1 w-full rounded-xl border border-white/[0.08] bg-[#24282E] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#22C55E] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-zinc-300">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="fan@example.com"
              className="mt-1 w-full rounded-xl border border-white/[0.08] bg-[#24282E] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-white/[0.08] bg-[#24282E] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-[#DC2626]/15 px-3 py-2 text-xs text-rose-300">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#22C55E] py-2.5 text-sm font-bold text-[#0B120E] transition hover:bg-[#4ADE80] disabled:opacity-50"
          >
            {mode === 'login' ? <LogIn className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <p className="mt-3 text-center text-[11px] text-zinc-500">
            Demo fan: <code className="text-zinc-300">fan@example.com</code> /{' '}
            <code className="text-zinc-300">password123</code>
          </p>
        )}
      </div>
    </div>
  );
}
