import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CalendarRange,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api, toQuery } from '../lib/api';
import { MEDICINE_TYPES, TYPE_LABELS } from '../lib/constants';
import { daysUntil, formatDate, formatTime, todayISO } from '../lib/utils';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { Card, Badge } from '../components/Card';
import { MedicineTypeIcon } from '../components/MedicineTypeIcon';
import { CardsSkeleton, EmptyState } from '../components/Feedback';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MedicineFormModal } from '../components/MedicineFormModal';

function MedicineCard({ medicine, onEdit, onDelete }) {
  const { user } = useAuth();
  const timeZone = user?.timezone;
  const today = todayISO(timeZone);
  const expiryDays = medicine.expiryDate ? daysUntil(medicine.expiryDate, timeZone) : null;
  const doses = medicine.todayDoses || [];
  const taken = medicine.todayTaken || 0;
  const progress = doses.length ? Math.round((taken / doses.length) * 100) : 0;

  return (
    <article className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
          <MedicineTypeIcon type={medicine.type} className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-[15px] font-semibold text-slate-900">{medicine.name}</h3>
          <p className="truncate text-[12px] text-slate-500">
            {medicine.dosage} · {TYPE_LABELS[medicine.type] || medicine.type}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => onEdit(medicine)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-brand-50 hover:text-brand-600"
            aria-label={`Edit ${medicine.name}`}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(medicine)}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            aria-label={`Delete ${medicine.name}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {medicine.isActive ? (
          <Badge tone="green" dot>
            Active
          </Badge>
        ) : medicine.endDate < today ? (
          <Badge tone="slate">Course ended</Badge>
        ) : (
          <Badge tone="sky">Starts {formatDate(medicine.startDate)}</Badge>
        )}
        {medicine.isExpired ? <Badge tone="rose">Expired</Badge> : null}
        {!medicine.isExpired && expiryDays !== null && expiryDays <= 30 ? (
          <Badge tone={expiryDays <= 7 ? 'amber' : 'sky'}>
            <ShieldAlert className="h-3 w-3" />
            {expiryDays === 0 ? 'Expires today' : `${expiryDays}d to expiry`}
          </Badge>
        ) : null}
        {medicine.notes ? <Badge tone="violet">Notes</Badge> : null}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {medicine.reminders?.map((reminder) => (
          <span
            key={`${reminder.label}-${reminder.time}`}
            className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-inset ring-slate-100"
          >
            {formatTime(reminder.time)}
            {reminder.label === 'custom' ? ` · ${reminder.customLabel || 'Custom'}` : ''}
          </span>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-1.5 text-[11.5px] text-slate-500">
        <CalendarRange className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        {formatDate(medicine.startDate)} – {formatDate(medicine.endDate)}
      </div>

      {medicine.expiryDate ? (
        <div className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-slate-500">
          <ShieldAlert className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          Expires {formatDate(medicine.expiryDate)}
        </div>
      ) : null}

      {doses.length > 0 ? (
        <div className="mt-auto border-t border-slate-100 pt-3.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span>Today’s doses</span>
            <span className="text-slate-700">
              {taken} / {doses.length} taken
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-500 to-sky-400"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            {doses.map((dose) => (
              <span
                key={dose._id}
                title={`${dose.label} ${formatTime(dose.localTime)} · ${dose.status}`}
                className={
                  dose.status === 'taken'
                    ? 'h-2 w-2 rounded-full bg-emerald-400'
                    : dose.status === 'missed'
                      ? 'h-2 w-2 rounded-full bg-rose-400'
                      : 'h-2 w-2 rounded-full bg-amber-300'
                }
              />
            ))}
          </div>
        </div>
      ) : null}

      {medicine.notes ? (
        <p className="mt-3 line-clamp-2 text-[11.5px] leading-relaxed text-slate-400 italic">“{medicine.notes}”</p>
      ) : null}
    </article>
  );
}

export function Medicines() {
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);

  const [data, setData] = useState({ medicines: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [type, status]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = toQuery({
        search: debouncedSearch,
        type,
        status,
        page,
        limit: 30,
      });
      const result = await api.get(`/medicines${query}`);
      setData(result);
      setError(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, type, status, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get('add') === '1') {
      setEditing(null);
      setFormOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete('add');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (medicine) => {
    setEditing(medicine);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      const result = await api.delete(`/medicines/${deleting._id}`);
      toast.success('Medicine deleted', result.message);
      setDeleting(null);
      if (data.medicines.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (requestError) {
      toast.error('Could not delete medicine', requestError.message);
    } finally {
      setDeleteBusy(false);
    }
  };

  const filtersActive = Boolean(debouncedSearch) || type !== 'all' || status !== 'all';
  const total = data.pagination?.total ?? 0;
  const pages = data.pagination?.pages ?? 1;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Medicine cabinet"
        title="Medicines"
        description="Add, edit and organise every medicine in your routine. Reminders are generated from these schedules."
        actions={
          <Button onClick={openAdd}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add medicine
          </Button>
        }
      />

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search medicines by name…"
            className="input-base pl-10"
            aria-label="Search medicines"
          />
        </div>
        <div className="flex gap-2.5">
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="input-base w-full sm:w-40"
            aria-label="Filter by medicine type"
          >
            <option value="all">All types</option>
            {MEDICINE_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="input-base w-full sm:w-40"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active today</option>
            <option value="ended">Course ended</option>
            <option value="expired">Expired</option>
          </select>
          <Button variant="outline" size="icon" className="h-10 w-10 shrink-0" onClick={() => load()} aria-label="Refresh list">
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {!loading && !error ? (
        <p className="text-[12px] font-medium text-slate-400">
          {total} medicine{total === 1 ? '' : 's'}
          {filtersActive ? ' matched your filters' : ' in your cabinet'}
        </p>
      ) : null}

      {error ? (
        <Card className="border-rose-200 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <AlertCircle className="h-5 w-5" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-slate-900">Could not load your medicines</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">{error}</p>
          <Button className="mt-5" onClick={() => load()}>
            <RefreshCw className="h-4 w-4" /> Try again
          </Button>
        </Card>
      ) : loading ? (
        <CardsSkeleton count={6} />
      ) : data.medicines.length === 0 ? (
        <Card>
          {filtersActive ? (
            <EmptyState
              icon={Search}
              title="No medicines match your filters"
              description="Try a different name, type or status."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('');
                    setType('all');
                    setStatus('all');
                    setPage(1);
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Pill}
              title="Your cabinet is empty"
              description="Add your first medicine to create a schedule and start receiving reminders."
              action={
                <Button onClick={openAdd}>
                  <Plus className="h-4 w-4" /> Add your first medicine
                </Button>
              }
            />
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.medicines.map((medicine) => (
            <MedicineCard key={medicine._id} medicine={medicine} onEdit={openEdit} onDelete={setDeleting} />
          ))}
        </div>
      )}

      {!loading && !error && pages > 1 ? (
        <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-4 py-3">
          <p className="text-[12px] font-medium text-slate-500">
            Page {page} of {pages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <MedicineFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        medicine={editing}
        onSaved={() => {
          load();
          setEditing(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={deleteBusy}
        title={`Delete ${deleting?.name || 'this medicine'}?`}
        description="This removes the medicine and its entire dose history. This action cannot be undone."
        confirmLabel="Delete medicine"
      />
    </div>
  );
}
