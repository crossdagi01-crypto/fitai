import { create } from 'zustand';
import type { NotificationStatus, NotificationAction } from '@/components/ui/notification-card';

export type Notification = {
  id: string;
  title: string;
  body: string;
  status: NotificationStatus;
  createdAt: string;
  actions?: NotificationAction[];
};

type NotificationState = {
  notifications: Notification[];
  isLoading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeNotification: (id: string) => Promise<void>;
  unreadCount: () => number;
};

export const useNotificationStore = create<NotificationState>()((set, get) => ({
  notifications: [],
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const data = await res.json();
        const formatted = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          body: item.body,
          status: item.status as NotificationStatus,
          createdAt: item.createdAt,
          actions: item.actions ? (item.actions as NotificationAction[]) : undefined
        }));
        set({ notifications: formatted });
      }
    } catch (err) {
      console.error('[FETCH_NOTIFICATIONS_STORE_ERROR]', err);
    } finally {
      set({ isLoading: false });
    }
  },

  markAsRead: async (id) => {
    // Optimistic update
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, status: 'read' as const } : n
      )
    }));

    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'read' })
      });
      if (!res.ok) {
        get().fetchNotifications();
      }
    } catch (err) {
      console.error('[MARK_AS_READ_STORE_ERROR]', err);
      get().fetchNotifications();
    }
  },

  markAllAsRead: async () => {
    // Optimistic update
    set((state) => ({
      notifications: state.notifications.map((n) => ({
        ...n,
        status: 'read' as const
      }))
    }));

    try {
      const res = await fetch('/api/notifications', {
        method: 'POST'
      });
      if (!res.ok) {
        get().fetchNotifications();
      }
    } catch (err) {
      console.error('[MARK_ALL_READ_STORE_ERROR]', err);
      get().fetchNotifications();
    }
  },

  removeNotification: async (id) => {
    // Optimistic update
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id)
    }));

    try {
      const res = await fetch(`/api/notifications/${id}`, {
        method: 'DELETE'
      });
      if (!res.ok) {
        get().fetchNotifications();
      }
    } catch (err) {
      console.error('[REMOVE_NOTIFICATION_STORE_ERROR]', err);
      get().fetchNotifications();
    }
  },

  unreadCount: () => get().notifications.filter((n) => n.status === 'unread').length
}));
