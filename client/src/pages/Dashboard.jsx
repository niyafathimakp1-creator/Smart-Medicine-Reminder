import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Pill,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { useDoseDueListener } from '../hooks/useReminderPolling';
import {
  formatDateShort,
  formatTime,
  formatWeekday,
  greeting,
  daysUntil,
} from '../lib/utils';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { StatCard, StatusBadge } from '../components/Stats';
import { Card, CardHeader, Badge } from '../components/Card';
import { ScheduleItem } from '../components/ScheduleItem';
import { ProgressRing } from '../components/ProgressRing';
import { DashboardSkeleton, EmptyState } from '../components/Feedback';

function WeeklyChart({ weekly }) {
  const max = Math.max(...weekly.map((day) => day.total), 1);
  return (
    <div>
      <div className="flex h-24 items-end gap-2" role="img" aria-label="Doses taken and missed over the last seven days">
        {weekly.map((day) => (
          <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
            <div
              className="flex w-full flex-col items-center justify-end gap-0.5"
              style={{ height: '76px' }}
              title={`${formatWeekday(day.date)}: ${day.taken} taken, ${day.missed} missed`}
            >
              {day.total === 0 ? (
                <div className="h-1 w-1/2 max-w-8 rounded-full bg-slate-100" />
              ) : (
                <>
                  {day.missed > 0 ? (
                    <div
                      className="w-1/2 max-w-8 rounded-t-[3px] bg-rose-300"
                      style={{ height: `${(day.missed / max) * 100}%` }}
                    />
                  ) : null}
                  {day.taken > 0 ? (
                    <div
                      className={`w-1/2 max-w-8 bg-gradient-to-t from-brand-500 to-sky-400 ${day.missed > 0 ? 'rounded-b-[3px]' : 'rounded-[3px]'}`}
                      style={{ height: `${(day.taken / max) * 100}%` }}
                    />
                  ) : null}
                </>
              )}
            </div>
            <span className="text-[10px] font-semibold text-slate-400">{formatWeekday(day.date).slice(0, 1)}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-center gap-4 text-[10.5px] font-medium text-slate-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-brand-500" /> Taken
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-rose-300" /> Missed
        </span>
      </div>
    </div>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [busyDose, setBusyDose] = useState(null);

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await api.get('/dashboard/stats');
        setStats(data);
        setError(null);
      } catch (requestError) {
        setError(requestError.message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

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
      setStats((previous) =>
        previous
          ? {
              ...previous,
              todaySchedule: previous.todaySchedule.map((item) =>
                item._id === dose._id ? { ...item, status } : item,
              ),
              completedDoses:
                previous.todaySchedule.filter((item) => item._id === dose._id
                  ? status === 'taken'
                  : item.status === 'taken').length,
              missedDoses:
                previous.todaySchedule.filter((item) => item._id === dose._id
                  ? status === 'missed'
                  : item.status === 'missed').length,
            }
          : previous,
      );
      load({ silent: true });
    } catch (requestError) {
      toast.error('Could not update dose', requestError.message);
    } finally {
      setBusyDose(null);
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const today = stats?.todaySchedule || [];
  const progress = stats?.todayReminders ? Math.round((stats.completedDoses / stats.todayReminders) * 100) : 0;
  const nextDose = today.find((dose) => dose.status === 'pending');

  if (loading) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Dashboard" title={`${greeting()}, ${firstName}`} description="Preparing today’s schedule…" />
        <DashboardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5">
        <PageHeader eyebrow="Dashboard" title="Dashboard" />
        <Card className="border-rose-200 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">We could not load your dashboard</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{error}</p>
          <Button className="mt-5" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard"
        title={`${greeting()}, ${firstName}`}
        description="Here is your medicine routine for today. Mark each dose as you go."
        actions={
          <>
            <Button variant="outline" size="md" onClick={() => load({ silent: true })} disabled={refreshing}>
              <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Link to="/app/medicines?add=1">
              <Button size="md">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add medicine
              </Button>
            </Link>
          </>
        }
      />

      {stats?.totalMedicines === 0 && stats?.todayReminders === 0 ? (
        <Card className="relative overflow-hidden border-brand-100 bg-gradient-to-br from-brand-50/70 via-white to-white p-6 sm:p-8">
          <div className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-brand-100/60 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-600 shadow-sm ring-1 ring-brand-100">
              <Sparkles className="h-6 w-6" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-slate-900">Let’s add your first medicine</h2>
              <p className="mt-1 max-w-lg text-sm leading-relaxed text-slate-500">
                Enter the dosage, course dates and the times you take it. We will build today’s schedule and start
                reminding you automatically.
              </p>
            </div>
            <Link to="/app/medicines?add=1" className="shrink-0">
              <Button size="lg">
                <Plus className="h-4 w-4" /> Add medicine
              </Button>
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Pill} tone="brand" label="Active medicines" value={stats?.totalMedicines ?? 0} hint="Courses running today" />
        <StatCard icon={CalendarClock} tone="sky" label="Today’s reminders" value={stats?.todayReminders ?? 0} hint={formatDateShort(stats?.today)} />
        <StatCard icon={CheckCircle2} tone="green" label="Doses completed" value={stats?.completedDoses ?? 0} hint={`${progress}% of today`} />
        <StatCard icon={AlertTriangle} tone="rose" label="Missed doses" value={stats?.missedDoses ?? 0} hint="Today" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="flex flex-col xl:col-span-2">
          <CardHeader
            icon={Clock3}
            title="Today’s schedule"
            description={`${today.length} dose${today.length === 1 ? '' : 's'} planned · ${stats?.pendingDoses ?? 0} still pending`}
            action={
              <Link to="/app/reminders" className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600 hover:text-brand-700">
                View all
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />

          <div className="flex-1 p-4 sm:p-5">
            {today.length === 0 ? (
              <EmptyState
                icon={CalendarClock}
                title="Nothing scheduled for today"
                description="Either your courses have not started yet, or today is a rest day. Add a medicine to plan your next dose."
                action={
                  <Link to="/app/medicines?add=1">
                    <Button size="sm" variant="secondary">
                      <Plus className="h-4 w-4" /> Add medicine
                    </Button>
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-slate-100/80">
                {today.map((dose) => (
                  <ScheduleItem
                    key={dose._id}
                    dose={dose}
                    busy={busyDose === dose._id}
                    onStatusChange={changeDoseStatus}
                  />
                ))}
              </ul>
            )}
          </div>

          {today.length > 0 ? (
            <div className="border-t border-slate-100 px-5 py-4 sm:px-6">
              <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
                <span>Daily progress</span>
                <span>
                  {stats?.completedDoses ?? 0} of {today.length} taken
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sky-400 transition-all duration-500"
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>
            </div>
          ) : null}
        </Card>

        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="section-title flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-brand-600" aria-hidden="true" />
                  Adherence
                </h2>
                <p className="mt-0.5 text-[13px] text-slate-500">Last 7 days</p>
              </div>
              <Badge tone={(stats?.adherenceRate ?? 0) >= 80 ? 'green' : (stats?.adherenceRate ?? 0) >= 50 ? 'amber' : 'rose'}>
                {stats?.adherenceRate == null ? 'No data' : (stats.adherenceRate >= 80 ? 'On track' : stats.adherenceRate >= 50 ? 'Needs focus' : 'At risk')}
              </Badge>
            </div>

            <div className="mt-4 flex flex-col items-center">
              <ProgressRing value={stats?.adherenceRate ?? 0} size={136} stroke={11} />
              <p className="mt-3 text-center text-[12px] text-slate-500">
                {stats?.adherenceRate == null
                  ? 'Mark a few doses to see your weekly adherence.'
                  : `${stats.adherenceRate}% of settled doses taken this week.`}
              </p>
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <WeeklyChart weekly={stats?.weekly ?? []} />
            </div>

            <div className="mt-4 flex items-center gap-2.5 rounded-xl bg-brand-50/70 px-3.5 py-3 text-[12px] ring-1 ring-inset ring-brand-100">
              <Clock3 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
              {nextDose ? (
                <p className="text-brand-900/80">
                  Next: <span className="font-semibold">{nextDose.medicine?.name}</span> at {formatTime(nextDose.localTime)}
                </p>
              ) : today.length > 0 ? (
                <p className="text-brand-900/80">All doses for today have been handled. Well done!</p>
              ) : (
                <p className="text-brand-900/80">No pending doses — enjoy your day.</p>
              )}
            </div>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon={BellRing}
            title="Upcoming reminders"
            description="The next doses on your schedule"
            action={
              <Link to="/app/reminders" className="text-[12px] font-semibold text-brand-600 hover:text-brand-700">
                All reminders
              </Link>
            }
          />
          <div className="p-4 sm:p-5">
            {stats?.upcoming?.length ? (
              <ul className="space-y-2.5">
                {stats.upcoming.map((dose) => (
                  <li key={dose._id} className="flex items-center gap-3 rounded-xl bg-slate-50/70 px-3 py-2.5 ring-1 ring-inset ring-slate-100">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm">
                      <Clock3 className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-slate-800">{dose.medicine?.name || 'Medicine'}</p>
                      <p className="truncate text-[11px] text-slate-400">{dose.medicine?.dosage}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[12px] font-semibold text-slate-700">{formatTime(dose.localTime)}</p>
                      <p className="text-[10px] text-slate-400">
                        {daysUntil(dose.localDate, user?.timezone) === 0 ? 'Today' : daysUntil(dose.localDate, user?.timezone) === 1 ? 'Tomorrow' : formatDateShort(dose.localDate)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={CheckCircle2}
                title="You are all caught up"
                description="There are no pending doses in the next 24 hours."
                className="py-8"
              />
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={ShieldAlert}
            title="Expiring soon"
            description="Check these before your next refill"
            action={
              <Link to="/app/medicines" className="text-[12px] font-semibold text-brand-600 hover:text-brand-700">
                Manage
              </Link>
            }
          />
          <div className="p-4 sm:p-5">
            {stats?.expiringSoon?.length || stats?.expired?.length ? (
              <ul className="space-y-2.5">
                {(stats.expiringSoon || []).map((medicine) => (
                  <li key={medicine._id} className="flex items-center gap-3 rounded-xl bg-amber-50/60 px-3 py-2.5 ring-1 ring-inset ring-amber-100">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-amber-600 shadow-sm">
                      <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-slate-800">{medicine.name}</p>
                      <p className="text-[11px] text-slate-400">Expires {formatDateShort(medicine.expiryDate)}</p>
                    </div>
                    <Badge tone={medicine.daysLeft <= 7 ? 'rose' : 'amber'}>
                      {medicine.daysLeft === 0 ? 'Today' : `${medicine.daysLeft}d left`}
                    </Badge>
                  </li>
                ))}
                {(stats.expired || []).map((medicine) => (
                  <li key={`expired-${medicine._id}`} className="flex items-center gap-3 rounded-xl bg-rose-50/60 px-3 py-2.5 ring-1 ring-inset ring-rose-100">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-rose-600 shadow-sm">
                      <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-slate-800">{medicine.name}</p>
                      <p className="text-[11px] text-slate-400">Expired {formatDateShort(medicine.expiryDate)}</p>
                    </div>
                    <Badge tone="rose">Expired</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={ShieldAlert}
                title="No expiry warnings"
                description="Nothing in your cabinet expires in the next 30 days."
                className="py-8"
              />
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
