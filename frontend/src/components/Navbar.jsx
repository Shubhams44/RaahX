import { useCallback, useEffect, useState } from 'react';
import { Menu, LogOut } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useInstitution } from '../context/InstitutionContext';
import NotificationDropdown from './NotificationDropdown';
import { resolveAssetUrl } from '../utils/formatters';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();
  const { institution } = useInstitution();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/notifications?limit=15');
      setNotifications(data.data || []);
      setUnreadCount(data.meta?.unreadCount ?? 0);
    } catch {
      // Fail silently on transient poll error
    }
  }, [user]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // Ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          {institution.logoUrl ? (
            <img
              src={resolveAssetUrl(institution.logoUrl)}
              alt={institution.institutionName}
              className="h-8 w-8 rounded-lg border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-xs font-bold text-white">
              RX
            </div>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <p className="truncate text-sm font-bold leading-tight text-secondary">
                {institution.institutionName}
              </p>
              {institution.institutionName !== 'ABESEC Ghaziabad' && (
                <span className="inline-flex shrink-0 items-center rounded-md border border-primary/20 bg-primary-light px-2 py-0.5 text-[11px] font-semibold text-primary">
                  ABESEC Ghaziabad
                </span>
              )}
            </div>
            <p className="truncate text-[11px] font-medium text-slate-500">
              RaahX Placement Portal · Cycle {institution.activeAcademicYear || 'Active'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <NotificationDropdown
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={handleMarkRead}
          onMarkAllRead={handleMarkAllRead}
        />

        <div className="hidden items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div className="text-left">
            <p className="text-xs font-semibold text-secondary leading-tight">{user?.name}</p>
            <p className="text-[11px] capitalize text-slate-500 leading-tight">{user?.role}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="btn-secondary px-3 py-2 text-xs"
          title="Sign out"
        >
          <LogOut className="h-4 w-4 text-slate-600" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
};

export default Navbar;

