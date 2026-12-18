import { useState } from 'react';
import { Bell } from 'lucide-react';
import { markAllNotificationsRead, markNotificationRead } from '../api/bookingClient';
import type { NotificationRecord } from '../types/booking';

interface NotificationsBellProps {
  items: NotificationRecord[];
  unreadCount: number;
  onRefresh: () => Promise<void>;
}

export const NotificationsBell = ({ items, unreadCount, onRefresh }: NotificationsBellProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleMarkRead = async (notification: NotificationRecord) => {
    if (notification.isRead || isUpdating) return;
    try {
      setIsUpdating(true);
      await markNotificationRead(notification.id);
      await onRefresh();
    } catch (error) {
      console.error('Nu s-a putut marca notificarea ca citită.', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || isUpdating) return;
    try {
      setIsUpdating(true);
      await markAllNotificationsRead();
      await onRefresh();
    } catch (error) {
      console.error('Nu s-au putut marca notificările ca citite.', error);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notificări"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-black/[0.06] bg-white text-[#48484A] shadow-sm transition hover:bg-[#F5F5F7]"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[#FF3B30] px-1 text-[10px] font-semibold leading-none text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <section
          aria-label="Notificări"
          className="absolute right-0 top-full z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-black/[0.08] bg-white shadow-[0_12px_36px_rgba(0,0,0,0.14)]"
        >
          <div className="flex items-center justify-between border-b border-black/[0.06] px-4 py-3">
            <h2 className="text-sm font-semibold text-[#1D1D1F]">Notificări</h2>
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={unreadCount === 0 || isUpdating}
              className="text-xs font-medium text-[#0071E3] transition hover:text-[#005BB5] disabled:cursor-not-allowed disabled:text-[#86868B]"
            >
              Marchează toate citite
            </button>
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[#86868B]">Nu ai notificări.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-black/[0.05] overflow-y-auto">
              {items.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => void handleMarkRead(notification)}
                    disabled={notification.isRead || isUpdating}
                    className={`w-full px-4 py-3 text-left transition hover:bg-[#F5F5F7] disabled:cursor-default ${
                      notification.isRead ? 'bg-white' : 'bg-[#0071E3]/[0.045]'
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span className="text-sm font-semibold text-[#1D1D1F]">{notification.title}</span>
                      {!notification.isRead && (
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#0071E3]" />
                      )}
                    </span>
                    <span className="mt-1 block text-xs leading-relaxed text-[#6E6E73]">
                      {notification.message}
                    </span>
                    <time
                      dateTime={notification.createdAt}
                      className="mt-2 block text-[10px] text-[#86868B]"
                    >
                      {new Date(notification.createdAt).toLocaleString('ro-RO')}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
};
