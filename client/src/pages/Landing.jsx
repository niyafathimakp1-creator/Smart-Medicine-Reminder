import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  HeartPulse,
  LockKeyhole,
  Menu,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    icon: BellRing,
    title: 'Reminders that actually arrive',
    text: 'Morning, afternoon, night or a custom time — browser notifications reach you at the right moment.',
    tone: 'bg-brand-50 text-brand-600 ring-brand-100',
  },
  {
    icon: CalendarClock,
    title: 'Every schedule in one place',
    text: 'Add dosage, type, course dates and up to eight daily reminders per medicine.',
    tone: 'bg-sky-50 text-sky-600 ring-sky-100',
  },
  {
    icon: TrendingUp,
    title: 'Adherence you can see',
    text: 'A weekly chart and daily progress ring show exactly how well you are keeping up.',
    tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  },
  {
    icon: ShieldCheck,
    title: 'Expiry warnings',
    text: 'Store expiry dates and get a heads-up a week before a medicine goes out of date.',
    tone: 'bg-amber-50 text-amber-600 ring-amber-100',
  },
  {
    icon: LockKeyhole,
    title: 'Private by design',
    text: 'Hashed passwords, httpOnly session cookies and strict per-user data access.',
    tone: 'bg-violet-50 text-violet-600 ring-violet-100',
  },
  {
    icon: Smartphone,
    title: 'Calm on every screen',
    text: 'A clear, uncluttered dashboard that works just as well on your phone as your desk.',
    tone: 'bg-rose-50 text-rose-600 ring-rose-100',
  },
];

const STEPS = [
  {
    title: 'Add your medicines',
    text: 'Name, dosage, type, course dates and the times you take them. It takes under a minute.',
  },
  {
    title: 'Allow notifications',
    text: 'One tap turns on browser reminders. We only alert you when a dose is actually due.',
  },
  {
    title: 'Track every dose',
    text: 'Mark doses taken or missed, watch your adherence grow and keep a complete history.',
  },
];

function DashboardMockup() {
  const doses = [
    { time: '8:00 AM', name: 'Metformin', dose: '500 mg · Tablet', state: 'taken' },
    { time: '2:00 PM', name: 'Vitamin D3', dose: '1000 IU · Capsule', state: 'pending' },
    { time: '9:00 PM', name: 'Metformin', dose: '500 mg · Tablet', state: 'pending' },
  ];
  return (
    <div className="relative mx-auto w-full max-w-[490px]">
      <div className="absolute -inset-8 rounded-full bg-gradient-to-tr from-brand-200/60 via-sky-100/70 to-white blur-3xl" aria-hidden="true" />

      <div className="relative rounded-[26px] border border-white/80 bg-white/90 p-4 shadow-lift ring-1 ring-slate-900/5 backdrop-blur sm:p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-slate-800">Today’s schedule</p>
              <p className="text-[9.5px] text-slate-400">Wednesday, 9 December</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-[9.5px] font-bold text-emerald-600 ring-1 ring-inset ring-emerald-100">
            1 of 3 done
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          {[
            { label: 'Medicines', value: '4' },
            { label: 'Reminders', value: '7' },
            { label: 'Adherence', value: '92%' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-slate-50 px-2.5 py-2 ring-1 ring-inset ring-slate-100">
              <p className="text-[9px] font-medium text-slate-400">{stat.label}</p>
              <p className="text-sm font-bold text-slate-900">{stat.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-3.5 space-y-1.5">
          {doses.map((dose, index) => (
            <div
              key={index}
              className="flex items-center gap-2.5 rounded-xl border border-slate-100 bg-white px-2.5 py-2"
            >
              <div className="w-[58px] shrink-0">
                <p className="text-[10.5px] font-bold text-slate-800">{dose.time}</p>
                <p className="text-[8.5px] font-medium text-slate-400">{index === 1 ? 'Afternoon' : index === 2 ? 'Night' : 'Morning'}</p>
              </div>
              <span className="h-6 w-px bg-slate-100" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold text-slate-900">{dose.name}</p>
                <p className="truncate text-[9.5px] text-slate-400">{dose.dose}</p>
              </div>
              <span
                className={
                  dose.state === 'taken'
                    ? 'inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-1 text-[9px] font-bold text-emerald-700'
                    : 'inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-1 text-[9px] font-bold text-amber-700'
                }
              >
                <span className={dose.state === 'taken' ? 'h-1 w-1 rounded-full bg-emerald-500' : 'h-1 w-1 rounded-full bg-amber-500'} />
                {dose.state === 'taken' ? 'Taken' : 'Pending'}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-3.5 flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-3 py-2.5 text-white">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-sky-200" aria-hidden="true" />
            <p className="text-[10px] font-semibold">Next dose in 12 minutes</p>
          </div>
          <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[9px] font-bold">2:00 PM</span>
        </div>
      </div>

      <div className="absolute -top-4 -left-4 hidden animate-slide-up items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-lift ring-1 ring-slate-900/5 sm:flex">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[9.5px] font-bold text-slate-800">Dose recorded</p>
          <p className="text-[8.5px] text-slate-400">Metformin · 8:00 AM</p>
        </div>
      </div>

      <div className="absolute -right-3 -bottom-5 hidden items-center gap-2 rounded-xl bg-white px-3 py-2 shadow-lift ring-1 ring-slate-900/5 sm:flex">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-[9.5px] font-bold text-slate-800">Reminder set</p>
          <p className="text-[8.5px] text-slate-400">Browser notification on</p>
        </div>
      </div>
    </div>
  );
}

export function Landing() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen scroll-smooth bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <Logo />
          <nav className="hidden items-center gap-7 text-[13px] font-semibold text-slate-600 md:flex" aria-label="Landing navigation">
            <a href="#features" className="transition hover:text-slate-900">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-slate-900">
              How it works
            </a>
            <a href="#security" className="transition hover:text-slate-900">
              Security
            </a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to="/app">
                <Button size="sm">
                  Open dashboard
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm">
                    Sign in
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get started free</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen((value) => !value)}
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen ? (
          <div className="border-t border-slate-100 bg-white px-5 py-4 md:hidden">
            <div className="flex flex-col gap-1 text-sm font-semibold text-slate-600">
              <a href="#features" onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-2 hover:bg-slate-50">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-2 hover:bg-slate-50">
                How it works
              </a>
              <a href="#security" onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-2 hover:bg-slate-50">
                Security
              </a>
            </div>
            <div className="mt-3 flex gap-2">
              {user ? (
                <Link to="/app" className="flex-1">
                  <Button className="w-full">Open dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" className="flex-1">
                    <Button variant="outline" className="w-full">
                      Sign in
                    </Button>
                  </Link>
                  <Link to="/register" className="flex-1">
                    <Button className="w-full">Get started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : null}
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="surface-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_75%)]" aria-hidden="true" />
          <div className="pointer-events-none absolute -top-32 right-0 h-[420px] w-[420px] rounded-full bg-brand-100/60 blur-3xl" aria-hidden="true" />

          <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-14 pb-16 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-8 lg:px-8 lg:pt-20 lg:pb-24">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-brand-700 shadow-sm ring-1 ring-inset ring-brand-100">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Your daily medicine companion
              </span>
              <h1 className="mt-5 text-[38px] leading-[1.08] font-extrabold tracking-tight text-slate-900 sm:text-[52px]">
                Never miss a dose,{' '}
                <span className="bg-gradient-to-r from-brand-600 to-sky-400 bg-clip-text text-transparent">
                  ever again.
                </span>
              </h1>
              <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slate-500 sm:text-base">
                MediTrack keeps your medicine schedule organised, nudges you at the right time, and shows you exactly
                how well you are doing — all in one calm dashboard.
              </p>

              <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                <Link to={user ? '/app' : '/register'}>
                  <Button size="lg" className="w-full sm:w-auto">
                    {user ? 'Open my dashboard' : 'Start tracking for free'}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
                <a href="#how-it-works">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto">
                    See how it works
                  </Button>
                </a>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-[12px] font-medium text-slate-500">
                {['No credit card needed', 'Private by default', 'Works on mobile'].map((item) => (
                  <li key={item} className="flex items-center gap-1.5">
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <Check className="h-2.5 w-2.5" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:pl-4">
              <DashboardMockup />
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-slate-100 bg-ink-50/60 py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-[11px] font-bold tracking-[0.16em] text-brand-600 uppercase">Everything you need</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-[36px]">
                Built around your daily routine
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-500">
                No spreadsheets, no sticky notes. Just a simple system that remembers your medicines so you don’t have
                to.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text, tone }) => (
                <div
                  key={title}
                  className="group rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift"
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${tone}`}>
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[15px] font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="py-16 sm:py-20">
          <div className="mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <p className="text-[11px] font-bold tracking-[0.16em] text-brand-600 uppercase">How it works</p>
                <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-[36px]">
                  Set it up once. Stay consistent.
                </h2>
                <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-500">
                  Three small steps turn a complicated routine into something you barely have to think about.
                </p>
                <div className="mt-7 inline-flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-inset ring-brand-100">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
                    <BellRing className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[12.5px] font-semibold text-slate-800">Works even when the tab is closed</p>
                    <p className="text-[11px] text-slate-500">Web Push delivers reminders straight to your browser.</p>
                  </div>
                </div>
              </div>

              <ol className="space-y-3">
                {STEPS.map((step, index) => (
                  <li
                    key={step.title}
                    className="flex gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-soft"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-sm font-bold text-white shadow-sm">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-semibold text-slate-900">{step.title}</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="security" className="border-y border-slate-100 bg-ink-50/60 py-16 sm:py-20">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
            <div>
              <p className="text-[11px] font-bold tracking-[0.16em] text-brand-600 uppercase">Privacy & security</p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-[36px]">
                Your health information is private.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-slate-500">
                Medicine details are personal. MediTrack is built so that only you can see or change your schedules and
                history.
              </p>
              <ul className="mt-6 space-y-3">
                {[
                  'Passwords are hashed with bcrypt — never stored in plain text.',
                  'Sessions use signed, httpOnly cookies that JavaScript cannot read.',
                  'Every API request is checked against the signed-in account.',
                  'Input is validated and sanitised on both the client and the server.',
                ].map((item) => (
                  <li key={item} className="flex gap-2.5 text-[13px] leading-relaxed text-slate-600">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                      <Check className="h-3 w-3" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-slate-200/70 bg-white p-6 shadow-soft sm:p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
                <LockKeyhole className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">A private space for your routine</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-slate-500">
                Your account is isolated from every other account. There are no public profiles, no ads and no selling
                of personal data.
              </p>
              <div className="mt-5 space-y-2.5">
                {[
                  ['Encrypted sessions', 'httpOnly + SameSite cookie'],
                  ['Password safety', 'bcrypt with salt'],
                  ['Data ownership', 'Only your account can read it'],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5">
                    <span className="text-[12px] font-medium text-slate-500">{label}</span>
                    <span className="text-[12px] font-semibold text-slate-800">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-20">
          <div className="mx-auto w-full max-w-5xl px-5 sm:px-6 lg:px-8">
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 px-6 py-10 text-center shadow-glow sm:px-12 sm:py-14">
              <div className="pointer-events-none absolute -top-20 -right-10 h-64 w-64 rounded-full bg-sky-400/20 blur-3xl" aria-hidden="true" />
              <div className="pointer-events-none absolute -bottom-24 -left-10 h-64 w-64 rounded-full bg-brand-400/20 blur-3xl" aria-hidden="true" />
              <div className="relative">
                <HeartPulse className="mx-auto h-9 w-9 text-sky-200" aria-hidden="true" />
                <h2 className="mx-auto mt-4 max-w-xl text-3xl font-bold tracking-tight text-white sm:text-[36px]">
                  Take one thing off your mind today.
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-[14.5px] leading-relaxed text-brand-100/90">
                  Set up your schedule in minutes and let MediTrack handle the remembering.
                </p>
                <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                  <Link to={user ? '/app' : '/register'}>
                    <Button size="lg" variant="light" className="w-full sm:w-auto">
                      {user ? 'Go to my dashboard' : 'Create my free account'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Link to="/login">
                    <Button
                      size="lg"
                      variant="outline-light"
                      className="w-full sm:w-auto"
                    >
                      I already have an account
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <Logo size="sm" />
            <p className="text-[11.5px] text-slate-400">A calmer way to keep up with your medicines.</p>
          </div>
          <div className="flex items-center gap-5 text-[12px] font-medium text-slate-500">
            <a href="#features" className="hover:text-slate-800">
              Features
            </a>
            <a href="#security" className="hover:text-slate-800">
              Security
            </a>
            <Link to="/login" className="hover:text-slate-800">
              Sign in
            </Link>
          </div>
        </div>
        <div className="border-t border-slate-100 py-4 text-center text-[11px] text-slate-400">
          © {new Date().getFullYear()} MediTrack. This app supports your routine and is not a substitute for medical advice.
        </div>
      </footer>
    </div>
  );
}
