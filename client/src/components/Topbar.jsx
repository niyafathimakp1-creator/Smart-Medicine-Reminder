import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Menu, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { formatTodayLong } from '../lib/utils';
import { Avatar } from './Sidebar';
import { Logo } from './Logo';

export function Topbar({ onMenu }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-ink-50/85 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenu}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-slate-800 lg:hidden"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden sm:block">
            <p className="text-[10px] font-bold tracking-[0.14em] text-slate-400 uppercase">Today</p>
            <p className="truncate text-sm font-semibold text-slate-800">{formatTodayLong(user?.timezone)}</p>
          </div>
          <div className="sm:hidden">
            <Logo to="/app" size="sm" />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/app/reminders"
            className="relative rounded-xl p-2 text-slate-500 transition hover:bg-white hover:text-brand-600"
            aria-label="Open today's reminders"
            title="Today's reminders"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-brand-500 ring-2 ring-ink-50" />
          </Link>
          <span className="hidden h-6 w-px bg-slate-200 sm:block" aria-hidden="true" />

          <div className="relative" ref={containerRef}>
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              className="flex items-center gap-2 rounded-xl p-1 pr-1.5 transition hover:bg-white sm:pr-2.5"
              aria-haspopup="menu"
              aria-expanded={open}
            >
              <Avatar user={user} size="sm" />
              <span className="hidden text-left sm:block">
                <span className="block max-w-[160px] truncate text-[13px] leading-tight font-semibold text-slate-800">
                  {user?.name}
                </span>
                <span className="block text-[11px] leading-tight text-slate-400">Patient account</span>
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" aria-hidden="true" />
            </button>

            {open ? (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 animate-slide-up overflow-hidden rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-lift"
              >
                <div className="border-b border-slate-100 px-3 py-2.5">
                  <p className="truncate text-[13px] font-semibold text-slate-900">{user?.name}</p>
                  <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
                </div>
                <Link
                  to="/app/settings"
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Settings className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Account settings
                </Link>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </header>
  );
}
