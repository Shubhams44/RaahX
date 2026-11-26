import { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck } from 'lucide-react';

const NotificationDropdown = ({ notifications = [], unreadCount = 0, onMarkRead, onMarkAllRead }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const effectiveUnread = unreadCount || notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-secondary"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {effectiveUnread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-white">
            {effectiveUnread > 9 ? '9+' : effectiveUnread}
          </span>
        )}
      </button>

      {open && (
        <div className="card-surface absolute right-0 mt-2 w-80 overflow-hidden z-40">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <span className="text-sm font-bold text-secondary">Notifications</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-500">{effectiveUnread} unread</span>
              {effectiveUnread > 0 && onMarkAllRead && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Read all
                </button>
              )}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                No notifications yet. Live alerts appear here as drives and applications update.
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item._id}
                  className={`flex items-start justify-between gap-2 px-4 py-3 text-xs ${
                    item.isRead ? 'bg-white' : 'bg-blue-50/40'
                  }`}
                >
                  <div>
                    <p className="font-semibold text-secondary">{item.title}</p>
                    <p className="mt-0.5 text-slate-600">{item.message}</p>
                  </div>
                  {!item.isRead && onMarkRead && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(item._id)}
                      className="rounded p-1 text-primary hover:bg-blue-50"
                      title="Mark as read"
                    >
                      <CheckCheck className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;

