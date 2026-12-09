import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { useAuth } from '../context/AuthContext.jsx';

export function NotFound() {
  const { user } = useAuth();

  return (
    <div className="surface-grid flex min-h-screen flex-col items-center justify-center bg-ink-50 px-5 text-center">
      <Logo />
      <span className="mt-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-soft ring-1 ring-slate-100">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <p className="mt-5 text-[11px] font-bold tracking-[0.18em] text-brand-600 uppercase">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">This page took a wrong turn</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500">
        The page you are looking for does not exist, or it may have been moved. Let’s get you back on track.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5">
        <Link to={user ? '/app' : '/'}>
          <Button>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {user ? 'Back to dashboard' : 'Back to home'}
          </Button>
        </Link>
        {!user ? (
          <Link to="/login">
            <Button variant="outline">Sign in</Button>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
