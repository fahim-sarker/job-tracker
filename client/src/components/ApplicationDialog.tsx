import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ApiError } from '../lib/api';
import { STATUSES, STATUS_META } from '../lib/types';
import type { Application, ApplicationInput, ApplicationStatus } from '../lib/types';
import { Alert, X } from './Icons';

interface ApplicationDialogProps {
  item: Application | null;
  defaultStatus: ApplicationStatus;
  onClose: () => void;
  onSave: (values: ApplicationInput, id?: string) => Promise<void>;
}

function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function toDateInput(iso: string) {
  return new Date(iso).toISOString().slice(0, 10);
}

export function ApplicationDialog({
  item,
  defaultStatus,
  onClose,
  onSave,
}: ApplicationDialogProps) {
  const [values, setValues] = useState<ApplicationInput>({
    company: item?.company ?? '',
    role: item?.role ?? '',
    status: item?.status ?? defaultStatus,
    jobUrl: item?.jobUrl ?? '',
    location: item?.location ?? '',
    salary:
      item?.salary === null || item?.salary === undefined ? '' : String(item.salary),
    notes: item?.notes ?? '',
    appliedAt: item ? toDateInput(item.appliedAt) : today(),
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  function update<K extends keyof ApplicationInput>(key: K, value: ApplicationInput[K]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      await onSave(values, item?.id);
      onClose();
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Could not save. Try again.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="card dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
      >
        <div className="dialog-head">
          <div>
            <h2 id="dialog-title">{item ? 'Edit application' : 'New application'}</h2>
            <p className="muted small">
              {item
                ? 'Update the details or move the stage.'
                : 'Add a role you want to track.'}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="dialog-form" onSubmit={handleSubmit}>
          <div className="field-row">
            <label className="field">
              <span>Company</span>
              <input
                autoFocus
                required
                maxLength={120}
                placeholder="Northwind"
                value={values.company}
                onChange={(event) => update('company', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Role</span>
              <input
                required
                maxLength={120}
                placeholder="Frontend engineer"
                value={values.role}
                onChange={(event) => update('role', event.target.value)}
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Stage</span>
              <select
                value={values.status}
                onChange={(event) =>
                  update('status', event.target.value as ApplicationStatus)
                }
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {STATUS_META[status].label}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Applied on</span>
              <input
                type="date"
                required
                value={values.appliedAt}
                onChange={(event) => update('appliedAt', event.target.value)}
              />
            </label>
          </div>

          <div className="field-row">
            <label className="field">
              <span>Location</span>
              <input
                maxLength={120}
                placeholder="Remote"
                value={values.location}
                onChange={(event) => update('location', event.target.value)}
              />
            </label>
            <label className="field">
              <span>Salary</span>
              <input
                type="number"
                min={0}
                max={100000000}
                step={1000}
                placeholder="Annual, optional"
                value={values.salary}
                onChange={(event) => update('salary', event.target.value)}
              />
            </label>
          </div>

          <label className="field">
            <span>Job post URL</span>
            <input
              type="url"
              maxLength={2048}
              placeholder="https://…"
              value={values.jobUrl}
              onChange={(event) => update('jobUrl', event.target.value)}
            />
          </label>

          <label className="field">
            <span>Notes</span>
            <textarea
              rows={4}
              maxLength={2000}
              placeholder="Contact, next steps, what to prepare…"
              value={values.notes}
              onChange={(event) => update('notes', event.target.value)}
            />
          </label>

          {error && (
            <p className="form-error" role="alert">
              <Alert size={16} /> {error}
            </p>
          )}

          <div className="dialog-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={pending}>
              {pending ? <span className="spinner" /> : null}
              {pending ? 'Saving…' : item ? 'Save changes' : 'Add application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  pending,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onCancel();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div
      className="overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div className="card dialog dialog-sm" role="alertdialog" aria-modal="true">
        <h2>{title}</h2>
        <p className="muted">{message}</p>
        <div className="dialog-actions">
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Keep it
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={onConfirm}
            disabled={pending}
          >
            {pending ? <span className="spinner" /> : null}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
