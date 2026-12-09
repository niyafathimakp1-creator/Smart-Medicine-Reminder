import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Eye, EyeOff, Lock, Mail, UserRound, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Button } from '../components/Button';
import { Input } from '../components/Form';
import { cn, validateEmail, validatePassword } from '../lib/utils';

const rules = [
  { label: 'At least 8 characters', test: (value) => value.length >= 8 },
  { label: 'One letter', test: (value) => /[A-Za-z]/.test(value) },
  { label: 'One number', test: (value) => /[0-9]/.test(value) },
];

export function Register() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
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
    if (form.name.trim().length < 2) nextErrors.name = 'Enter your full name (at least 2 characters).';
    const emailError = validateEmail(form.email);
    if (emailError) nextErrors.email = emailError;
    const passwordError = validatePassword(form.password);
    if (passwordError) nextErrors.password = passwordError;
    if (form.password !== form.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        timezone,
      });
      toast.success('Account created', 'Welcome to MediTrack. Add your first medicine to get started.');
      navigate('/app', { replace: true });
    } catch (error) {
      if (error.fieldErrors) setErrors(error.fieldErrors);
      else setErrors({ form: error.message });
      toast.error('Could not create account', error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-7">
        <h2 className="text-[26px] font-bold tracking-tight text-slate-900">Create your account</h2>
        <p className="mt-1.5 text-sm text-slate-500">Free to start. Your medicine data stays private.</p>
      </div>

      {errors.form ? (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700" role="alert">
          {errors.form}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Input
          label="Full name"
          icon={UserRound}
          autoComplete="name"
          placeholder="e.g. Niya Sharma"
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          error={errors.name}
          autoFocus
          maxLength={60}
        />
        <Input
          label="Email address"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={(event) => update('email', event.target.value)}
          error={errors.email}
        />

        <div className="relative">
          <Input
            label="Password"
            type={showPassword ? 'text' : 'password'}
            icon={Lock}
            autoComplete="new-password"
            placeholder="Create a strong password"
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

        <ul className="grid grid-cols-3 gap-1.5" aria-label="Password requirements">
          {rules.map((rule) => {
            const passed = rule.test(form.password);
            return (
              <li
                key={rule.label}
                className={cn(
                  'flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[10.5px] font-semibold ring-1 ring-inset transition',
                  passed
                    ? 'bg-emerald-50 text-emerald-700 ring-emerald-100'
                    : 'bg-slate-50 text-slate-400 ring-slate-100',
                )}
              >
                <span
                  className={cn(
                    'flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full',
                    passed ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400',
                  )}
                >
                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                </span>
                <span className="truncate">{rule.label}</span>
              </li>
            );
          })}
        </ul>

        <Input
          label="Confirm password"
          type={showPassword ? 'text' : 'password'}
          icon={Lock}
          autoComplete="new-password"
          placeholder="Repeat your password"
          value={form.confirmPassword}
          onChange={(event) => update('confirmPassword', event.target.value)}
          error={errors.confirmPassword}
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          {submitting ? 'Creating account…' : (
            <>
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Create account
            </>
          )}
        </Button>
      </form>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-slate-400">
        By creating an account you agree to keep your prescription details accurate. MediTrack is a reminder tool, not
        medical advice.
      </p>

      <p className="mt-5 text-center text-[13px] text-slate-500">
        Already have an account?{' '}
        <Link to="/login" className="link">
          Sign in
        </Link>
      </p>
    </div>
  );
}
