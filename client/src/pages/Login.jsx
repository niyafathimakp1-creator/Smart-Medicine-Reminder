import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button } from '../components/Button';
import { Input } from '../components/Form';
import { validateEmail } from '../lib/utils';

export function Login() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!previous[key] && !previous.form) return previous;
      const next = { ...previous };
      delete next[key];
      delete next.form;
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const emailError = validateEmail(form.email);
    if (emailError) nextErrors.email = emailError;
    if (!form.password) nextErrors.password = 'Enter your password.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: form.email.trim(), password: form.password });
      toast.success('Welcome back', `Signed in as ${user.email}`);
      const destination = location.state?.from?.pathname || '/app';
      navigate(destination, { replace: true });
    } catch (error) {
      if (error.fieldErrors) setErrors(error.fieldErrors);
      else setErrors({ form: error.message });
      toast.error('Sign in failed', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-7">
        <h2 className="text-[26px] font-bold tracking-tight text-slate-900">Welcome back</h2>
        <p className="mt-1.5 text-sm text-slate-500">Sign in to see today’s medicine schedule.</p>
      </div>

      {errors.form ? (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {errors.form}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
          autoFocus
        />

        <div>
          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              icon={Lock}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              error={errors.password}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-[38px] right-3 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? 'Signing in…' : (
            <>
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Sign in
            </>
          )}
        </Button>
      </form>

      <div className="mt-6 rounded-xl bg-slate-50 p-3.5 text-center ring-1 ring-inset ring-slate-100">
        <p className="text-xs text-slate-500">
          Demo account — <span className="font-semibold text-slate-700">demo@smartmedicine.app</span> /{' '}
          <span className="font-semibold text-slate-700">Demo1234</span>
        </p>
        <p className="mt-1 text-[11px] text-slate-400">Run <code className="rounded bg-white px-1 py-0.5">npm run seed</code> to create it.</p>
      </div>

      <p className="mt-7 text-center text-[13px] text-slate-500">
        New to MediTrack?{' '}
        <Link to="/register" className="link">
          Create a free account
        </Link>
      </p>
    </div>
  );
}
