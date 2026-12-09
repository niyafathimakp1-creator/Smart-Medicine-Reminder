import { Check, Clock, RotateCcw, X } from 'lucide-react';
import { TYPE_LABELS } from '../lib/constants';
import { cn, formatTime } from '../lib/utils';
import { StatusBadge } from './Stats';
import { Spinner } from './Feedback';

/**
 * One dose in a day list: time, medicine details, status and actions.
 */
export function ScheduleItem({ dose, onStatusChange, busy = false, className }) {
  const medicine = dose.medicine || {};
  const isPending = dose.status === 'pending';

  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-xl border border-transparent px-2 py-3 transition-colors hover:border-slate-100 hover:bg-slate-50/70 sm:flex-nowrap sm:gap-4 sm:px-3',
        className,
      )}
    >
      <div className="flex w-[74px] shrink-0 flex-col">
        <span className="text-[13px] font-semibold text-slate-800 tabular-nums">{formatTime(dose.localTime)}</span>
        <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">{dose.label}</span>
      </div>

      <span className="hidden h-9 w-px bg-slate-100 sm:block" aria-hidden="true" />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">{medicine.name || 'Medicine'}</p>
        <p className="truncate text-xs text-slate-500">
          {medicine.dosage || 'Dosage not set'}
          {medicine.type ? ` · ${TYPE_LABELS[medicine.type] || medicine.type}` : ''}
        </p>
      </div>

      <StatusBadge status={dose.status} />

      <div className="flex items-center gap-1">
        {busy ? (
          <span className="flex h-8 w-8 items-center justify-center">
            <Spinner className="h-4 w-4" />
          </span>
        ) : isPending ? (
          <>
            <button
              type="button"
              onClick={() => onStatusChange?.(dose, 'taken')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200 transition hover:bg-emerald-100"
              aria-label={`Mark ${medicine.name || 'dose'} as taken`}
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Taken</span>
            </button>
            <button
              type="button"
              onClick={() => onStatusChange?.(dose, 'missed')}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white px-2.5 text-xs font-semibold text-slate-500 ring-1 ring-inset ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200"
              aria-label={`Mark ${medicine.name || 'dose'} as missed`}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Miss</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => onStatusChange?.(dose, 'pending')}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Undo status change"
            title="Undo"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </li>
  );
}

export function DuePill({ children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
      <Clock className="h-3 w-3" aria-hidden="true" />
      {children}
    </span>
  );
}
