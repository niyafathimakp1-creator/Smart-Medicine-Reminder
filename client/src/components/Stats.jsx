import { cn } from '../lib/utils';
import { STATUS_STYLES } from '../lib/constants';
import { Skeleton } from './Feedback';

const TONES = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-100',
  sky: 'bg-sky-50 text-sky-600 ring-sky-100',
  green: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  rose: 'bg-rose-50 text-rose-600 ring-rose-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
};

export function StatCard({ label, value, hint, icon: Icon, tone = 'brand', loading = false }) {
  return (
    <div className="card relative overflow-hidden p-5">
      <div className="flex items-start justify-between gap-3">
        <span className={cn('flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset', TONES[tone])}>
          <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        </span>
        {hint ? <span className="pt-1 text-[11px] font-semibold text-slate-400">{hint}</span> : null}
      </div>
      <p className="mt-4 text-[13px] font-medium text-slate-500">{label}</p>
      {loading ? (
        <Skeleton className="mt-1.5 h-7 w-14" />
      ) : (
        <p className="mt-0.5 text-[26px] leading-8 font-bold tracking-tight text-slate-900">{value}</p>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.pending;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
        style.className,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', style.dot)} aria-hidden="true" />
      {style.label}
    </span>
  );
}
