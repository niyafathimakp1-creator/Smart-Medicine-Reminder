import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock3,
  History as HistoryIcon,
  Plus,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { useDoseDueListener } from '../hooks/useReminderPolling';
import { formatDate, formatTime } from '../lib/utils';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { Card, Badge } from '../components/Card';
import { ScheduleItem } from '../components/ScheduleItem';
import { ProgressRing } from '../components/ProgressRing';
import { EmptyState, LoadingScreen } from '../components/Feedback';

export function Reminders() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyDose, setBusyDose] = useState(null);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const result = await api.get('/reminders/today');
      setData(result);
      setError(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useDoseDueListener(useCallback(() => load({ silent: true }), [load]));

  const changeDoseStatus = async (dose, status) => {
    setBusyDose(dose._id);
    try {
      const result = await api.patch(`/doses/${dose._id}/status`, { status });
      toast.success(
        status === 'taken' ? 'Dose marked as taken' : status === 'missed' ? 'Dose marked as missed' : 'Dose reset',
        result.message,
      );
      await load({ silent: true });
    } catch (requestError) {
      toast.error('Could not update dose', requestError.message);
    } finally {
      setBusyDose(null);
    }
  };

  const grouped = useMemo(() => {
    const doses = data?.doses ?? [];
    const due = [];
    const later = [];
    const done = [];
    for (const dose of doses) {
      if (dose.status !== 'pending') done.push(dose);
      else if (new Date(dose.scheduledFor).getTime() <= Date.now()) due.push(dose);
      else later.push(dose);
    }
    return { due, later, done };
  }, [data]);

  const nextDose = [...grouped.due, ...grouped.later][0];
  const pendingCount = (data?.summary?.pending ?? 0);

  if (loading) {
    return (
      <div>
        <PageHeader eyebrow="Reminders" title="Today’s reminders" description="Loading your schedule…" />
        <div className="mt-5">
          <LoadingScreen label="Building today’s timeline…" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <PageHeader eyebrow="Reminders" title="Today’s reminders" />
        <Card className="mt-5 border-rose-200 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Could not load today’s reminders</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{error}</p>
          <Button className="mt-5" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Today"
        title="Today’s reminders"
        description={formatDate(data?.date, { weekday: 'long' })}
        actions={
          <>
            <Link to="/app/history">
              <Button variant="outline">
                <HistoryIcon className="h-4 w-4" aria-hidden="true" />
                History
              </Button>
            </Link>
            <Link to="/app/medicines?add=1">
              <Button>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add medicine
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr_1fr]">
        <Card className="flex items-center gap-4 p-5">
          <ProgressRing value={data?.summary?.total ? Math.round((data.summary.taken / data.summary.total) * 100) : 0} size={92} stroke={9}>
            <span className="text-xl font-bold text-slate-900">
              {data?.summary?.taken ?? 0}
              <span className="text-sm font-semibold text-slate-400">/{data?.summary?.total ?? 0}</span>
            </span>
            <span className="text-[9px] font-bold tracking-wide text-slate-400 uppercase">Taken</span>
          </ProgressRing>
          <div>
            <h2 className="text-[15px] font-semibold text-slate-900">Daily progress</h2>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-slate-500">
              {data?.summary?.total === 0
                ? 'No doses are scheduled for today.'
                : pendingCount > 0
                  ? `${pendingCount} dose${pendingCount === 1 ? '' : 's'} still waiting for you.`
                  : 'Every dose for today has been recorded.'}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <Badge tone="green" dot>
                {data?.summary?.taken ?? 0} taken
              </Badge>
              <Badge tone="rose" dot>
                {data?.summary?.missed ?? 0} missed
              </Badge>
              <Badge tone="amber" dot>
                {pendingCount} pending
              </Badge>
            </div>
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
            <Clock3 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Next dose</p>
            {nextDose ? (
              <>
                <p className="truncate text-[15px] font-semibold text-slate-900">{nextDose.medicine?.name}</p>
                <p className="text-[12px] text-slate-500">
                  {formatTime(nextDose.localTime)} · {nextDose.medicine?.dosage}
                </p>
              </>
            ) : (
              <>
                <p className="text-[15px] font-semibold text-slate-900">Nothing pending</p>
                <p className="text-[12px] text-slate-500">You are all caught up for today.</p>
              </>
            )}
          </div>
        </Card>

        <Card className="flex items-center gap-4 p-5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-100">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Notification status</p>
            <p className="text-[13px] font-semibold text-slate-800">
              {typeof Notification !== 'undefined' && Notification.permission === 'granted'
                ? 'Browser alerts are on'
                : 'Browser alerts are off'}
            </p>
            <Link to="/app/settings" className="mt-0.5 inline-flex text-[11.5px] font-semibold text-brand-600 hover:text-brand-700">
              {typeof Notification !== 'undefined' && Notification.permission === 'granted' ? 'Manage settings →' : 'Turn on reminders →'}
            </Link>
          </div>
        </Card>
      </div>

      {data?.summary?.total === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarClock}
            title="No doses scheduled for today"
            description="Add a medicine with a start date of today or earlier to see reminders here."
            action={
              <Link to="/app/medicines?add=1">
                <Button>
                  <Plus className="h-4 w-4" /> Add medicine
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-5 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <h2 className="section-title flex items-center gap-2">
                <BellRing className="h-4 w-4 text-brand-600" aria-hidden="true" />
                Timeline
              </h2>
              <RefreshCw
                className="h-3.5 w-3.5 cursor-pointer text-slate-400 hover:text-slate-600"
                onClick={() => load({ silent: true })}
                aria-label="Refresh reminders"
              />
            </div>

            <div className="p-4 sm:p-5">
              {grouped.due.length > 0 ? (
                <section className="mb-5">
                  <h3 className="mb-1 flex items-center gap-2 px-1 text-[11px] font-bold tracking-wider text-amber-600 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" /> Due now
                  </h3>
                  <ul className="divide-y divide-slate-100/80">
                    {grouped.due.map((dose) => (
                      <ScheduleItem key={dose._id} dose={dose} busy={busyDose === dose._id} onStatusChange={changeDoseStatus} />
                    ))}
                  </ul>
                </section>
              ) : null}

              {grouped.later.length > 0 ? (
                <section className="mb-5">
                  <h3 className="mb-1 flex items-center gap-2 px-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    <span className="h-1.5 w-1.5 rounded-full bg-brand-400" /> Later today
                  </h3>
                  <ul className="divide-y divide-slate-100/80">
                    {grouped.later.map((dose) => (
                      <ScheduleItem key={dose._id} dose={dose} busy={busyDose === dose._id} onStatusChange={changeDoseStatus} />
                    ))}
                  </ul>
                </section>
              ) : null}

              {grouped.done.length > 0 ? (
                <section>
                  <h3 className="mb-1 flex items-center gap-2 px-1 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    <CheckCircle2 className="h-3 w-3" /> Handled
                  </h3>
                  <ul className="divide-y divide-slate-100/80">
                    {grouped.done.map((dose) => (
                      <ScheduleItem key={dose._id} dose={dose} busy={busyDose === dose._id} onStatusChange={changeDoseStatus} />
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          </Card>

          <Card className="h-fit p-5">
            <h2 className="section-title">How reminders work</h2>
            <ul className="mt-3 space-y-3.5 text-[12.5px] leading-relaxed text-slate-500">
              {[
                ['At the scheduled time', 'We raise a browser notification and an in-app alert while MediTrack is open.'],
                ['When the app is closed', 'Web Push delivers the reminder to your device, as long as notifications are enabled in Settings.'],
                ['If you miss it', 'A dose is automatically marked as missed two hours after its time, so your history stays accurate.'],
                ['You stay in control', 'Tap Taken or Miss any time — including undoing a status with the reset button.'],
              ].map(([title, text], index) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                    {index + 1}
                  </span>
                  <span>
                    <span className="block font-semibold text-slate-800">{title}</span>
                    {text}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 rounded-xl bg-amber-50/70 p-3 text-[11.5px] leading-relaxed text-amber-800 ring-1 ring-inset ring-amber-100">
              This app is a reminder tool. Always follow the schedule your doctor or pharmacist gave you.
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
