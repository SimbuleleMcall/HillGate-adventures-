import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import Cookies from 'js-cookie';
import { Activity, Booking, Package, Review, Slot, PromoCode, Notification, User, DashboardKPIs } from '@/types';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

// ── Axios Instance ────────────────────────────────────
const api: AxiosInstance = axios.create({
  baseURL: `${BASE}/api/v1`,
  timeout: 15000,
  withCredentials: true,                        // send httpOnly refresh cookie
  headers: { 'Content-Type': 'application/json' },
});

// ── Request Interceptor: attach access token ──────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response Interceptor: auto-refresh on 401 ─────────
let refreshing = false;
let refreshQueue: Array<{ resolve: (t: string) => void; reject: (e: unknown) => void }> = [];

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status === 401 && !original._retry &&
        (error.response.data as any)?.code === 'TOKEN_EXPIRED') {
      original._retry = true;

      if (refreshing) {
        return new Promise((resolve, reject) => {
          refreshQueue.push({
            resolve: (token) => { original.headers.Authorization = `Bearer ${token}`; resolve(api(original)); },
            reject,
          });
        });
      }

      refreshing = true;
      try {
        const { data } = await axios.post(`${BASE}/api/v1/auth/refresh`, {}, { withCredentials: true });
        const newToken: string = data.accessToken;
        setAccessToken(newToken);
        refreshQueue.forEach(({ resolve }) => resolve(newToken));
        refreshQueue = [];
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch (refreshErr) {
        refreshQueue.forEach(({ reject: rej }) => rej(refreshErr));
        refreshQueue = [];
        clearAccessToken();
        if (typeof window !== 'undefined') window.location.href = '/auth/login?expired=1';
        return Promise.reject(refreshErr);
      } finally {
        refreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

// ── Token helpers (in-memory + sessionStorage fallback) ─
let _token: string | null = null;
export const getAccessToken  = () => _token || (typeof window !== 'undefined' ? sessionStorage.getItem('hga_at') : null);
export const setAccessToken  = (t: string) => { _token = t; if (typeof window !== 'undefined') sessionStorage.setItem('hga_at', t); };
export const clearAccessToken = () => { _token = null; if (typeof window !== 'undefined') sessionStorage.removeItem('hga_at'); };

// ── Error helper ──────────────────────────────────────
export function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const d = err.response?.data;
    if (d?.details?.length) return d.details.map((e: any) => e.message).join(', ');
    return d?.error || d?.message || err.message;
  }
  return err instanceof Error ? err.message : 'An unexpected error occurred';
}

// ══════════════════════════════════════════════════════
//  AUTH API
// ══════════════════════════════════════════════════════
export const authApi = {
  register: (data: { firstName: string; lastName: string; email: string; phone?: string; password: string }) =>
    api.post('/auth/register', data),

  login: (data: { email: string; password: string }) =>
    api.post<{ accessToken: string; user: User }>('/auth/login', data),

  logout: () => api.post('/auth/logout'),

  refresh: () => api.post<{ accessToken: string; user: User }>('/auth/refresh'),

  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),

  resetPassword: (token: string, password: string) => api.post('/auth/reset-password', { token, password }),

  verifyEmail: (token: string) => api.get(`/auth/verify/${token}`),

  me: () => api.get<{ user: User }>('/auth/me'),

  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    api.post('/auth/change-password', data),

  updateProfile: (data: Partial<User>) => api.put('/users/profile', data),
};

// ══════════════════════════════════════════════════════
//  ACTIVITY API
// ══════════════════════════════════════════════════════
export const activityApi = {
  list: (params?: { category?: string; featured?: boolean; search?: string; sort?: string; page?: number; limit?: number }) =>
    api.get<{ activities: Activity[]; total: number }>('/activities', { params }),

  get: (idOrSlug: string) =>
    api.get<{ activity: Activity; slots: Slot[]; reviews: Review[] }>(`/activities/${idOrSlug}`),

  create: (data: Partial<Activity>) => api.post('/activities', data),

  update: (id: string, data: Partial<Activity>) => api.put(`/activities/${id}`, data),

  delete: (id: string) => api.delete(`/activities/${id}`),
};

// ══════════════════════════════════════════════════════
//  SLOT API
// ══════════════════════════════════════════════════════
export const slotApi = {
  list: (params?: { activityId?: string; date?: string; from?: string; to?: string }) =>
    api.get<{ slots: Slot[] }>('/slots', { params }),

  create: (data: Partial<Slot> & { activityId: string; slotDate: string; startTime: string; endTime: string; capacity: number }) =>
    api.post('/slots', data),

  update: (id: string, data: Partial<Slot>) => api.put(`/slots/${id}`, data),

  delete: (id: string) => api.delete(`/slots/${id}`),
};

// ══════════════════════════════════════════════════════
//  BOOKING API
// ══════════════════════════════════════════════════════
export const bookingApi = {
  create: (data: {
    slotId: string; guestCount: number;
    firstName: string; lastName: string; email: string; phone?: string;
    notes?: string; promoCode?: string; packageId?: string; activityName?: string;
  }) => api.post<{ booking: { id: string; reference: string; status: string; total: number } }>('/bookings', data),

  myBookings: (params?: { page?: number; limit?: number }) =>
    api.get<{ bookings: Booking[]; total: number }>('/bookings/my', { params }),

  get: (id: string) => api.get<{ booking: Booking }>(`/bookings/${id}`),

  cancel: (id: string, reason?: string) => api.patch(`/bookings/${id}/cancel`, { reason }),

  // Admin
  all: (params?: { status?: string; search?: string; date?: string; page?: number; limit?: number }) =>
    api.get<{ bookings: Booking[]; total: number }>('/bookings', { params }),

  confirm: (id: string) => api.patch(`/bookings/${id}/confirm`),
};

// ══════════════════════════════════════════════════════
//  PAYMENT API
// ══════════════════════════════════════════════════════
export const paymentApi = {
  initiate: (bookingId: string) =>
    api.post<{ payfastUrl: string; payfastData: Record<string, string>; paymentId: string }>('/payments/initiate', { bookingId }),

  status: (bookingId: string) => api.get(`/payments/${bookingId}/status`),
};

// ══════════════════════════════════════════════════════
//  PACKAGE API
// ══════════════════════════════════════════════════════
export const packageApi = {
  list: () => api.get<{ packages: Package[] }>('/packages'),

  get: (id: string) => api.get<{ package: Package }>(`/packages/${id}`),

  create: (data: Partial<Package> & { activityIds?: string[] }) => api.post('/packages', data),

  update: (id: string, data: Partial<Package>) => api.put(`/packages/${id}`, data),

  delete: (id: string) => api.delete(`/packages/${id}`),
};

// ══════════════════════════════════════════════════════
//  REVIEW API
// ══════════════════════════════════════════════════════
export const reviewApi = {
  list: (params?: { activityId?: string; status?: string; page?: number }) =>
    api.get<{ reviews: Review[] }>('/reviews', { params }),

  create: (data: { activityId: string; bookingId?: string; rating: number; title?: string; comment: string }) =>
    api.post('/reviews', data),

  approve: (id: string) => api.patch(`/reviews/${id}/approve`),
  reject:  (id: string) => api.patch(`/reviews/${id}/reject`),
  reply:   (id: string, reply: string) => api.post(`/reviews/${id}/reply`, { reply }),
  delete:  (id: string) => api.delete(`/reviews/${id}`),
};

// ══════════════════════════════════════════════════════
//  PROMO API
// ══════════════════════════════════════════════════════
export const promoApi = {
  list: () => api.get<{ promos: PromoCode[] }>('/promos'),

  validate: (data: { code: string; activityId?: string; subtotal: number }) =>
    api.post<{ valid: boolean; discount: number; promo: PromoCode }>('/promos/validate', data),

  create: (data: Partial<PromoCode> & { validFrom?: string; validUntil?: string }) =>
    api.post('/promos', data),

  toggle: (id: string) => api.patch(`/promos/${id}/toggle`),
  delete: (id: string) => api.delete(`/promos/${id}`),
};

// ══════════════════════════════════════════════════════
//  NOTIFICATION API
// ══════════════════════════════════════════════════════
export const notificationApi = {
  list: () => api.get<{ notifications: Notification[]; unreadCount: number }>('/notifications'),
  markRead:    (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  broadcast:   (data: { title: string; body: string; type?: string }) => api.post('/notifications/broadcast', data),
};

// ══════════════════════════════════════════════════════
//  GALLERY API
// ══════════════════════════════════════════════════════
export const galleryApi = {
  list:   (params?: { activityId?: string; featured?: boolean }) => api.get('/gallery', { params }),
  create: (data: { imageUrl: string; caption?: string; activityId?: string; isFeatured?: boolean }) => api.post('/gallery', data),
  delete: (id: string) => api.delete(`/gallery/${id}`),
};

// ══════════════════════════════════════════════════════
//  ADMIN API
// ══════════════════════════════════════════════════════
export const adminApi = {
  dashboard:       () => api.get<{ kpis: DashboardKPIs; revenueByMonth: any[]; topActivities: any[]; bookingsByStatus: any[]; recentBookings: any[] }>('/reports/dashboard'),
  exportBookings:  (params?: { from?: string; to?: string; status?: string }) =>
                     api.get('/reports/export/bookings', { params, responseType: 'blob' }),
  getSettings:     () => api.get('/admin/settings'),
  updateSetting:   (key: string, value: string) => api.put(`/admin/settings/${key}`, { value }),
  listUsers:       (params?: { search?: string; role?: string; page?: number }) => api.get('/admin/users', { params }),
  updateUserRole:  (id: string, role: string) => api.patch(`/admin/users/${id}/role`, { role }),
  toggleUser:      (id: string) => api.patch(`/admin/users/${id}/toggle`),
  auditLog:        (params?: { page?: number; action?: string }) => api.get('/admin/audit-log', { params }),
};

export default api;
