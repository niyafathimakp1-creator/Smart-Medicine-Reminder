import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  History as HistoryIcon,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import { api, toQuery } from '../lib/api';
import { STATUS_STYLES, TYPE_LABELS } from '../lib/constants';
import { cn, formatDate, formatTime } from '../lib/utils';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { StatusBadge } from '../components/Stats';
import { MedicineTypeIcon } from '../components/MedicineTypeIcon';
import { EmptyState, Skeleton } from '../components/Feedback';

const TABS = [
  { value: 'all', label: 'All doses' },
  { value: 'taken', label: 'Taken' },
  { value: 'missed', label: 'Missed' },
  { value: 'pending', label: 'Pending' },
];

function Subject({ dose }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-100">
        <MedicineTypeIcon type={dose.medicine?.type} className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[13px] font-semibold text-slate-800">{dose.medicine?.name || 'Deleted medicine'}</p>
        <p className="truncate text-[11px] text-slate-400">
          {dose.medicine?.dosage}
          {dose.medicine?.type ? ` · ${TYPE_LABELS[dose.medicine.type] || dose.medicine.type}` : ''}
        </p>
      </div>
    </div>
  );
}

export function History() {
  const toast = useToast();
  const [status, setStatus] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ items: [], summary: null, pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = toQuery({ status, from, to, search: debouncedSearch, page, limit: 10 });
      const result = await api.get(`/doses/history${query}`);
      setData(result);
      setError(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [status, from, to, debouncedSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  const resetStatus = async (dose) => {
    setBusy(dose._id);
    try {
      const result = await api.patch(`/doses/${dose._id}/status`, { status: 'pending' });
      toast.success('Dose reset', result.message);
      await load();
    } catch (requestError) {
      toast.error('Could not reset dose', requestError.message);
    } finally {
      setBusy(null);
    }
  };

  const clearFilters = () => {
    setStatus('all');
    setFrom('');
    setTo('');
    setSearch('');
    setPage(1);
  };

  const filtersActive = status !== 'all' || Boolean(from) || Boolean(to) || Boolean(debouncedSearch);
  const summary = data.summary || { total: 0, taken: 0, missed: 0, pending: 0 };
  const pages = data.pagination?.pages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Dose log"
        title="Medicine history"
        description="Every scheduled dose, with what was taken and what was missed. Undo a mistake any time."
        actions={
          <Link to="/app/reminders">
            <Button variant="outline">
              <HistoryIcon className="h-4 w-4" aria-hidden="true" />
              Today’s reminders
            </Button>
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total doses', value: summary.total, tone: 'text-slate-900 bg-white' },
          { label: 'Taken', value: summary.taken, tone: 'text-emerald-700 bg-emerald-50/60' },
          { label: 'Missed', value: summary.missed, tone: 'text-rose-700 bg-rose-50/60' },
          { label: 'Pending', value: summary.pending, tone: 'text-amber-700 bg-amber-50/60' },
        ].map((item) => (
          <div key={item.label} className={cn('rounded-xl border border-slate-200/70 px-4 py-3', item.tone)}>
            <p className="text-[11px] font-semibold tracking-wide uppercase opacity-70">{item.label}</p>
            <p className="mt-0.5 text-xl font-bold">{item.value}</p>
          </div>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                }}
                className={cn(
                  'rounded-lg px-3 py-1.5 text-[12px] font-semibold transition',
                  status === tab.value
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'bg-slate-50 text-slate-500 hover:bg-slate-100 hover:text-slate-700',
                )}
                aria-pressed={status === tab.value}
              >
                {tab.label}
                {tab.value !== 'all' ? (
                  <span className={cn('ml-1.5', status === tab.value ? 'text-brand-100' : 'text-slate-400')}>
                    {summary[tab.value]}
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_150px_150px_auto]">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by medicine name…"
                className="input-base pl-10"
                aria-label="Search dose history by medicine"
              />
            </div>
            <input
              type="date"
              value={from}
              onChange={(event) => {
                setFrom(event.target.value);
                setPage(1);
              }}
              className="input-base"
              aria-label="From date"
              max={to || undefined}
            />
            <input
              type="date"
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                setPage(1);
              }}
              className="input-base"
              aria-label="To date"
              min={from || undefined}
            />
            <Button variant="ghost" onClick={clearFilters} disabled={!filtersActive} className="justify-center">
              <X className="h-4 w-4" aria-hidden="true" />
              Clear
            </Button>
          </div>
        </div>

        {error ? (
          <div className="p-8 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertCircle className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-slate-900">Could not load your history</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{error}</p>
            <Button className="mt-5" onClick={() => load()}>
              Try again
            </Button>
          </div>
        ) : loading ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="h-9 flex-1" />
                <Skeleton className="h-6 w-24" />
                <Skeleton className="h-6 w-20 rounded-full" />
              </div>
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <EmptyState
            icon={CalendarRange}
            title={filtersActive ? 'No doses match these filters' : 'No dose history yet'}
            description={
              filtersActive
                ? 'Try a wider date range or clear the filters to see everything.'
                : 'Once you start tracking doses, every taken and missed medicine will appear here.'
            }
            action={
              filtersActive ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : (
                <Link to="/app/reminders">
                  <Button>Go to reminders</Button>
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="bg-slate-50/70 text-[10.5px] font-bold tracking-wider text-slate-400 uppercase">
                    <th className="px-5 py-2.5">Medicine</th>
                    <th className="px-4 py-2.5">Scheduled</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-5 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((dose) => (
                    <tr key={dose._id} className="border-t border-slate-100 text-[13px] transition hover:bg-slate-50/50">
                      <td className="px-5 py-3">
                        <Subject dose={dose} />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-700">{formatDate(dose.localDate, { weekday: 'short' })}</p>
                        <p className="text-[11.5px] text-slate-400 tabular-nums">
                          {formatTime(dose.localTime)} · {dose.label}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <StatusBadge status={dose.status} />
                          {dose.autoMissed ? <span className="text-[10px] text-slate-400">auto-marked</span> : null}
                        </div>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {dose.status !== 'pending' ? (
                          <Button
                            variant="ghost"
                            size="xs"
                            loading={busy === dose._id}
                            onClick={() => resetStatus(dose)}
                            title="Undo and set back to pending"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Undo
                          </Button>
                        ) : (
                          <span className="text-[11px] text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-slate-100 md:hidden">
              {data.items.map((dose) => (
                <li key={dose._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <Subject dose={dose} />
                    <StatusBadge status={dose.status} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <p className="text-[11.5px] text-slate-500">
                      {formatDate(dose.localDate, { weekday: 'short' })} · {formatTime(dose.localTime)} · {dose.label}
                    </p>
                    {dose.status !== 'pending' ? (
                      <Button variant="ghost" size="xs" loading={busy === dose._id} onClick={() => resetStatus(dose)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Undo
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {!loading && !error && data.items.length > 0 ? (
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 sm:px-5">
            <p className="text-[11.5px] font-medium text-slate-500">
              Showing {(data.pagination.page - 1) * data.pagination.limit + 1}–
              {Math.min(data.pagination.page * data.pagination.limit, data.pagination.total)} of {data.pagination.total}
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                disabled={page <= 1}
                onClick={() => setPage((value) => value - 1)}
                aria-label="Previous page"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="px-1 text-[12px] font-semibold text-slate-600">
                {page} / {pages}
              </span>
              <Button
                variant="outline"
                size="icon"
                disabled={page >= pages}
                onClick={() => setPage((value) => value + 1)}
                aria-label="Next page"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}
      </Card>
    </div>
  );
}
