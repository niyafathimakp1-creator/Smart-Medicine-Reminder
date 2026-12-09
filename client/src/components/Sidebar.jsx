import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BellRing,
  History,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Pill,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { cn } from '../lib/utils';
import { Logo } from './Logo';
import { Button } from './Button';

const ICONS = {
  dashboard: LayoutDashboard,
  pill: Pill,
  bell: BellRing,
  history: History,
  settings: Settings,
};

export const NAV_LINKS = [
  { to: '/app', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/app/medicines', label: 'Medicines', icon: 'pill' },
  { to: '/app/reminders', label: 'Today’s reminders', icon: 'bell' },
  { to: '/app/history', label: 'History', icon: 'history' },
  { to: '/app/settings', label: 'Settings', icon: 'settings' },
];

export function Avatar({ user, size = 'md' }) {
  const sizes = { sm: 'h-8 w-8 text-[11px]', md: 'h-9 w-9 text-xs', lg: 'h-12 w-12 text-sm' };
  const initials =
    user?.initials ||
    user?.name
      ?.split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') ||
    'U';

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-100 to-brand-200 font-bold text-brand-800 ring-1 ring-brand-200',
        sizes[size],
      )}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

function NavItems({ onNavigate }) {
  return (
    <nav className="flex flex-col gap-1" aria-label="Main navigation">
      {NAV_LINKS.map((item) => {
        const Icon = ICONS[item.icon];
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-semibold transition',
                isActive
                  ? 'bg-brand-50 text-brand-700'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={cn(
                    'absolute top-1/2 left-0 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-brand-600 transition-opacity',
                    isActive ? 'opacity-100' : 'opacity-0',
                  )}
                  aria-hidden="true"
                />
                <Icon
                  className={cn('h-[18px] w-[18px] shrink-0', isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600')}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

function SidebarContent({ onNavigate }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6 pb-5">
        <Logo to="/app" />
      </div>

      <div className="px-4">
        <Button
          className="w-full"
          size="md"
          onClick={() => {
            onNavigate?.();
            navigate('/app/medicines?add=1');
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add medicine
        </Button>
      </div>

      <div className="mt-6 flex-1 overflow-y-auto px-4 pb-4">
        <p className="px-3 pb-2 text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">Workspace</p>
        <NavItems onNavigate={onNavigate} />

        <div className="mt-6 rounded-2xl bg-gradient-to-br from-brand-50 via-white to-sky-50 p-4 ring-1 ring-inset ring-brand-100/80">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
          </span>
          <p className="mt-2.5 text-[13px] font-semibold text-slate-800">Stay on track</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
            Allow browser notifications so you never miss a dose — even when this tab is closed.
          </p>
          <NavLink
            to="/app/settings"
            onClick={onNavigate}
            className="mt-2.5 inline-flex text-[11.5px] font-semibold text-brand-700 hover:text-brand-800"
          >
            Set up notifications →
          </NavLink>
        </div>
      </div>

      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3 rounded-xl px-1 py-1">
          <Avatar user={user} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-slate-800">{user?.name}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Desktop sidebar. */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-slate-200/70 bg-white lg:block">
      <SidebarContent />
    </aside>
  );
}

/** Mobile slide-over navigation. */
export function MobileSidebar({ open, onClose }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] lg:hidden">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/40 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div className="relative h-full w-[86%] max-w-[300px] animate-slide-in-right bg-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-4 z-10 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
        <SidebarContent onNavigate={onClose} />
      </div>
    </div>
  );
}
