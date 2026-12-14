import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, ApiError } from '../lib/api';
import { initials } from '../lib/format';
import { STATUSES, STATUS_META } from '../lib/types';
import type {
  Application,
  ApplicationInput,
  ApplicationStatus,
  User,
} from '../lib/types';
import { ApplicationDialog, ConfirmDialog } from './ApplicationDialog';
import { Board } from './Board';
import { BoardIcon, ListIcon, LogOut, Moon, Plus, Search, Sparkles, Sun } from './Icons';
import { Overview } from './Overview';
import { TableView } from './TableView';
import { Toasts } from './Toasts';
import type { Toast } from './Toasts';

interface WorkspaceProps {
  user: User;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSignOut: () => void;
}

interface DialogState {
  item: Application | null;
  status: ApplicationStatus;
}

function toPayload(values: ApplicationInput) {
  return {
    company: values.company.trim(),
    role: values.role.trim(),
    status: values.status,
    jobUrl: values.jobUrl.trim(),
    location: values.location.trim(),
    salary: values.salary.trim() === '' ? null : Number(values.salary),
    notes: values.notes.trim(),
    appliedAt: new Date(`${values.appliedAt}T12:00:00`).toISOString(),
  };
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function Workspace({ user, theme, onToggleTheme, onSignOut }: WorkspaceProps) {
  const [items, setItems] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ApplicationStatus>('ALL');
  const [view, setView] = useState<'board' | 'table'>('board');
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [confirm, setConfirm] = useState<Application | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((current) => [...current, { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  // The fetch runs in an async callback, so no state is set during the effect body.
  useEffect(() => {
    let active = true;
    api
      .list()
      .then((page) => {
        if (active) setItems(page.data);
      })
      .catch((caught) => {
        if (!active) return;
        setLoadError(
          caught instanceof ApiError ? caught.message : 'Could not load applications.',
        );
        if (caught instanceof ApiError && caught.status === 401) onSignOut();
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey, onSignOut]);

  function retry() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!term) return true;
      return `${item.company} ${item.role} ${item.location ?? ''} ${item.notes ?? ''}`
        .toLowerCase()
        .includes(term);
    });
  }, [items, query, statusFilter]);

  async function handleSave(values: ApplicationInput, id?: string) {
    if (id) {
      const { data } = await api.update(id, toPayload(values));
      setItems((current) => current.map((item) => (item.id === id ? data : item)));
      notify('Application updated');
    } else {
      const { data } = await api.create(toPayload(values));
      setItems((current) => [data, ...current]);
      notify('Application added');
    }
  }

  async function handleMove(item: Application, status: ApplicationStatus) {
    const previous = items;
    setItems((current) =>
      current.map((entry) => (entry.id === item.id ? { ...entry, status } : entry)),
    );
    try {
      const { data } = await api.update(item.id, { status });
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? data : entry)),
      );
      notify(`Moved to ${STATUS_META[status].label}`);
    } catch (caught) {
      setItems(previous);
      notify(
        caught instanceof ApiError ? caught.message : 'Could not move the card.',
        'error',
      );
    }
  }

  async function handleDelete() {
    if (!confirm) return;
    setDeleting(true);
    try {
      await api.remove(confirm.id);
      setItems((current) => current.filter((item) => item.id !== confirm.id));
      notify(`Removed ${confirm.company}`);
      setConfirm(null);
    } catch (caught) {
      notify(
        caught instanceof ApiError ? caught.message : 'Could not delete the item.',
        'error',
      );
    } finally {
      setDeleting(false);
    }
  }

  const firstName = user.name.split(/\s+/)[0] ?? user.name;

  return (
    <div className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            JT
          </span>
          <span className="brand-name">Job Tracker</span>
        </div>

        <div className="topbar-search">
          <Search size={16} />
          <input
            type="search"
            placeholder="Search company, role, location or notes"
            aria-label="Search applications"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <div className="topbar-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <div className="user-chip">
            <span className="avatar avatar-sm" aria-hidden="true">
              {initials(user.name)}
            </span>
            <span className="user-name">{user.name}</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      <main className="workspace">
        <section className="page-head">
          <div>
            <p className="eyebrow">
              <Sparkles size={14} /> {greeting()}, {firstName}
            </p>
            <h1>Your pipeline</h1>
            <p className="muted">
              {items.length === 0
                ? 'Add your first role to start the board.'
                : `${items.length} application${items.length === 1 ? '' : 's'} tracked · ${STATUS_META.INTERVIEW.label.toLowerCase()} stage has ${
                    items.filter((item) => item.status === 'INTERVIEW').length
                  }`}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setDialog({ item: null, status: 'APPLIED' })}
          >
            <Plus size={16} /> New application
          </button>
        </section>

        <Overview items={items} />

        <section className="toolbar" aria-label="Filters">
          <div className="chips" role="group" aria-label="Filter by stage">
            <button
              type="button"
              className={statusFilter === 'ALL' ? 'chip active' : 'chip'}
              onClick={() => setStatusFilter('ALL')}
            >
              All <span className="chip-count">{items.length}</span>
            </button>
            {STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                className={statusFilter === status ? 'chip active' : 'chip'}
                onClick={() => setStatusFilter(status)}
              >
                <span className={`dot dot-${status.toLowerCase()}`} aria-hidden="true" />
                {STATUS_META[status].short}
                <span className="chip-count">
                  {items.filter((item) => item.status === status).length}
                </span>
              </button>
            ))}
          </div>

          <div className="view-switch" role="group" aria-label="View">
            <button
              type="button"
              className={view === 'board' ? 'active' : ''}
              onClick={() => setView('board')}
              aria-pressed={view === 'board'}
            >
              <BoardIcon size={16} /> Board
            </button>
            <button
              type="button"
              className={view === 'table' ? 'active' : ''}
              onClick={() => setView('table')}
              aria-pressed={view === 'table'}
            >
              <ListIcon size={16} /> Table
            </button>
          </div>
        </section>

        {loading ? (
          <div className="board skeleton-board" aria-label="Loading applications">
            {STATUSES.map((status) => (
              <div className="column" key={status}>
                <div className="skeleton skeleton-line" />
                <div className="skeleton skeleton-card" />
                <div className="skeleton skeleton-card" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="card empty">
            <h2>We could not load your applications</h2>
            <p className="muted">{loadError}</p>
            <button type="button" className="btn btn-primary" onClick={retry}>
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="card empty">
            <span className="empty-art" aria-hidden="true">
              <Sparkles size={26} />
            </span>
            <h2>Your pipeline is empty</h2>
            <p className="muted">
              Add the roles you have applied to. Each one becomes a card you can move as
              your search moves.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setDialog({ item: null, status: 'APPLIED' })}
            >
              <Plus size={16} /> Add your first application
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="card empty">
            <h2>Nothing matches that filter</h2>
            <p className="muted">Try another search or clear the stage filter.</p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setQuery('');
                setStatusFilter('ALL');
              }}
            >
              Clear filters
            </button>
          </div>
        ) : view === 'board' ? (
          <Board
            items={visible}
            onEdit={(item) => setDialog({ item, status: item.status })}
            onDelete={setConfirm}
            onMove={(item, status) => void handleMove(item, status)}
            onAdd={(status) => setDialog({ item: null, status })}
          />
        ) : (
          <TableView
            items={visible}
            onEdit={(item) => setDialog({ item, status: item.status })}
            onDelete={setConfirm}
          />
        )}
      </main>

      {dialog && (
        <ApplicationDialog
          item={dialog.item}
          defaultStatus={dialog.status}
          onClose={() => setDialog(null)}
          onSave={handleSave}
        />
      )}

      {confirm && (
        <ConfirmDialog
          title="Delete this application?"
          message={`${confirm.role} at ${confirm.company} will be removed. This cannot be undone.`}
          confirmLabel="Delete"
          pending={deleting}
          onCancel={() => setConfirm(null)}
          onConfirm={() => void handleDelete()}
        />
      )}

      <Toasts
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((current) => current.filter((toast) => toast.id !== id))
        }
      />
    </div>
  );
}
