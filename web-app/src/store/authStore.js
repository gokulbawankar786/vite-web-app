import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI } from '../api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      loading: false,
      error: null,

      setAuth: (user, token) => {
        localStorage.setItem('pharmalink_token', token);
        set({ user, token, error: null });
      },

      login: async (email, password) => {
        set({ loading: true, error: null });
        try {
          const { data } = await authAPI.login({ email, password });
          localStorage.setItem('pharmalink_token', data.token);
          set({ user: data.user, token: data.token, loading: false });
          return { success: true, role: data.user.role };
        } catch (err) {
          const msg = err.response?.data?.message || 'Login failed';
          set({ loading: false, error: msg });
          return { success: false, error: msg };
        }
      },

      register: async (formData) => {
        set({ loading: true, error: null });
        try {
          const { data } = await authAPI.register(formData);
          localStorage.setItem('pharmalink_token', data.token);
          set({ user: data.user, token: data.token, loading: false });
          return { success: true, role: data.user.role };
        } catch (err) {
          const msg = err.response?.data?.message || 'Registration failed';
          set({ loading: false, error: msg });
          return { success: false, error: msg };
        }
      },

      logout: () => {
        localStorage.removeItem('pharmalink_token');
        localStorage.removeItem('pharmalink_user');
        set({ user: null, token: null });
      },

      updateUser: (updates) => set(state => ({ user: { ...state.user, ...updates } })),

      refreshUser: async () => {
        try {
          const { data } = await authAPI.getMe();
          set({ user: data.user });
        } catch {}
      },

      isRole: (role) => get().user?.role === role,
      isLoggedIn: () => !!get().token,
    }),
    {
      name: 'pharmalink_auth',
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);

export default useAuthStore;
