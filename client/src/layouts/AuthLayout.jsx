import { Link, Outlet } from 'react-router-dom';
import { BellRing, CheckCircle2, ShieldCheck, Smartphone } from 'lucide-react';
import { Logo } from '../components/Logo';

const BENEFITS = [
  {
    icon: BellRing,
    title: 'Reminders that arrive on time',
    text: 'Morning, afternoon, night or any custom time you choose.',
  },
  {
    icon: ShieldCheck,
    title: 'Your health data stays yours',
    text: 'Private accounts with encrypted passwords and secure sessions.',
  },
  {
    icon: Smartphone,
    title: 'Works on every device',
    text: 'A calm, responsive dashboard on desktop, tablet and phone.',
  },
];

export function AuthLayout() {
  return (
    <div className="flex min-h-screen bg-white">
      <aside className="relative hidden w-[46%] overflow-hidden bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-10 py-10 text-white lg:flex lg:flex-col">
        <div className="surface-grid pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-brand-400/20 blur-3xl" aria-hidden="true" />

        <div className="relative">
          <Link to="/" className="inline-flex items-center gap-2.5" aria-label="Back to MediTrack home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-700">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight text-white">
              Medi<span className="text-sky-300">Track</span>
            </span>
          </Link>
        </div>

        <div className="relative mt-auto mb-auto max-w-md py-10">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold tracking-wide text-sky-100 ring-1 ring-inset ring-white/15">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
            Smart Medicine Reminder
          </span>
          <h1 className="mt-5 text-[34px] leading-[1.15] font-bold tracking-tight text-white">
            Never miss a dose again.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-brand-100/90">
            Organise your medicines, get gentle reminders at the right time, and see your adherence at a glance.
          </p>

          <ul className="mt-8 space-y-4">
            {BENEFITS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sky-200 ring-1 ring-inset ring-white/10">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[13.5px] font-semibold text-white">{title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-brand-200/80">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative rounded-2xl bg-white/10 p-4 ring-1 ring-inset ring-white/15 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[12.5px] font-semibold text-white">Today’s doses</p>
              <p className="text-[11.5px] text-brand-200/80">You are 3 of 4 on track — keep it up</p>
            </div>
            <span className="ml-auto text-lg font-bold text-white">75%</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-sky-300 to-emerald-300" />
          </div>
        </div>
      </aside>

      <main className="flex flex-1 flex-col">
        <div className="flex items-center justify-between px-6 py-5 lg:px-10">
          <div className="lg:hidden">
            <Logo to="/" />
          </div>
          <div className="ml-auto text-[13px] text-slate-500">
            <Link to="/" className="font-semibold text-slate-600 hover:text-brand-600">
              ← Back to home
            </Link>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-8 sm:px-8">
          <div className="w-full max-w-[420px]">
            <Outlet />
          </div>
        </div>

        <footer className="px-6 pb-6 text-center text-[11px] text-slate-400 lg:px-10">
          © {new Date().getFullYear()} MediTrack. Your medicine data is private to your account.
        </footer>
      </main>
    </div>
  );
}
