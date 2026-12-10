import React, { useEffect, useState } from 'react';
import { Bell, Check } from 'lucide-react';
import { api } from '../services/api';
import { supabase } from '../services/supabase';
import { NotificationItem } from '../types';

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);

  const loadNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setItems(res.data?.items || []);
    } catch {
      // ignore if backend not running
    }
  };

  useEffect(() => {
    loadNotifications();
    const sb = supabase;
    if (!sb) return;
    const channel = sb
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => {
          loadNotifications();
        }
      )
      .subscribe();
    return () => {
      sb.removeChannel(channel);
    };
  }, []);

  const markRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch {
      // ignore
    }
  };

  const unreadCount = items.filter((n) => !n.is_read).length;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 bg-[#DC2626] text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden">
          <div className="px-4 py-3 bg-[#101B2D] text-white flex items-center justify-between">
            <span className="text-sm font-semibold">Alerts & Notifications</span>
            <span className="text-xs text-slate-300">{unreadCount} unread</span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <p className="p-4 text-sm text-slate-500 text-center">No notifications yet.</p>
            ) : (
              items.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 text-sm ${n.is_read ? 'bg-white' : 'bg-blue-50/50'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#101B2D]">{n.title}</p>
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="text-xs text-[#2563EB] hover:underline flex items-center gap-0.5 shrink-0"
                      >
                        <Check className="w-3.5 h-3.5" /> Read
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
