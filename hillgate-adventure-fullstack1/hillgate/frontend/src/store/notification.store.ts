// src/store/notification.store.ts
import { create } from 'zustand';
import { Notification } from '@/types';
import { notificationApi } from '@/lib/api';

interface NotifStore {
  notifications: Notification[];
  unreadCount:   number;
  isLoading:     boolean;
  fetch:         () => Promise<void>;
  markRead:      (id: string) => void;
  markAllRead:   () => void;
}

export const useNotifStore = create<NotifStore>((set, get) => ({
  notifications: [],
  unreadCount:   0,
  isLoading:     false,

  async fetch() {
    set({ isLoading: true });
    try {
      const { data } = await notificationApi.list();
      set({ notifications: data.notifications, unreadCount: data.unreadCount, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  markRead(id) {
    notificationApi.markRead(id).catch(() => {});
    set(s => ({
      notifications: s.notifications.map(n => n.id === id ? { ...n, isRead: true } : n),
      unreadCount:   Math.max(0, s.unreadCount - 1),
    }));
  },

  markAllRead() {
    notificationApi.markAllRead().catch(() => {});
    set(s => ({
      notifications: s.notifications.map(n => ({ ...n, isRead: true })),
      unreadCount:   0,
    }));
  },
}));

// Re-export everything from one place
export { useAuthStore }    from './auth.store';
export { useBookingStore } from './booking.store';
