import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { User } from '@/types';
import { authApi, setAccessToken, clearAccessToken } from '@/lib/api';

interface AuthStore {
  user:            User | null;
  accessToken:     string | null;
  isLoading:       boolean;
  isAuthenticated: boolean;
  isAdmin:         boolean;
  isStaff:         boolean;
  login:           (email: string, password: string) => Promise<void>;
  register:        (data: { firstName: string; lastName: string; email: string; phone?: string; password: string }) => Promise<void>;
  logout:          () => Promise<void>;
  loadMe:          () => Promise<void>;
  setUser:         (user: User, token: string) => void;
  updateProfile:   (data: Partial<User>) => Promise<void>;
}

const ADMIN_ROLES = new Set(['admin', 'super_admin']);
const STAFF_ROLES = new Set(['staff', 'manager', 'admin', 'super_admin']);

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user:        null,
      accessToken: null,
      isLoading:   false,

      get isAuthenticated() { return !!get().user; },
      get isAdmin()  { return ADMIN_ROLES.has(get().user?.role || ''); },
      get isStaff()  { return STAFF_ROLES.has(get().user?.role || ''); },

      setUser(user, token) {
        setAccessToken(token);
        set({ user, accessToken: token });
      },

      async login(email, password) {
        set({ isLoading: true });
        try {
          const { data } = await authApi.login({ email, password });
          setAccessToken(data.accessToken);
          set({ user: data.user, accessToken: data.accessToken, isLoading: false });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      async register(data) {
        set({ isLoading: true });
        try {
          const { data: res } = await authApi.register(data);
          setAccessToken(res.accessToken);
          set({ user: res.user, accessToken: res.accessToken, isLoading: false });
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      async logout() {
        try { await authApi.logout(); } catch { /* silent */ }
        clearAccessToken();
        set({ user: null, accessToken: null });
      },

      async loadMe() {
        try {
          const { data } = await authApi.me();
          set({ user: data.user });
        } catch {
          set({ user: null, accessToken: null });
          clearAccessToken();
        }
      },

      async updateProfile(data) {
        const { data: res } = await authApi.updateProfile(data);
        set({ user: res as unknown as User });
      },
    }),
    {
      name:    'hga-auth',
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? sessionStorage : { getItem: () => null, setItem: () => {}, removeItem: () => {} }
      ),
      partialize: (s) => ({ user: s.user, accessToken: s.accessToken }),
      onRehydrateStorage: () => (state) => {
        if (state?.accessToken) setAccessToken(state.accessToken);
      },
    }
  )
);
