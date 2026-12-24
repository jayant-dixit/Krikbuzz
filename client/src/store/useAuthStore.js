import { create } from 'zustand';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function loadAuth() {
  try {
    const raw = localStorage.getItem('krikbuzz_auth');
    return raw ? JSON.parse(raw) : { token: null, user: null };
  } catch {
    return { token: null, user: null };
  }
}

function saveAuth(data) {
  try {
    localStorage.setItem('krikbuzz_auth', JSON.stringify(data));
  } catch {
    // ignore
  }
}

const initial = loadAuth();

export const useAuthStore = create((set) => ({
  token: initial.token,
  user: initial.user,
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      saveAuth({ token: data.token, user: data.user });
      set({ token: data.token, user: data.user, loading: false });
      return true;
    } catch (err) {
      set({ error: err.message, loading: false });
      return false;
    }
  },

  signup: async (name, email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_URL}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Signup failed');
      saveAuth({ token: data.token, user: data.user });
      set({ token: data.token, user: data.user, loading: false });
      return true;
    } catch (err) {
      set({ error: err.message, loading: false });
      return false;
    }
  },

  logout: () => {
    saveAuth({ token: null, user: null });
    set({ token: null, user: null, error: null });
  },
}));
