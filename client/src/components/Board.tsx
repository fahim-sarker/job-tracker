import { useState } from 'react';
import type { DragEvent } from 'react';
import { hue, initials, timeAgo } from '../lib/format';
import { STATUSES, STATUS_META } from '../lib/types';
import type { Application, ApplicationStatus } from '../lib/types';
import { LinkIcon, MapPin, Pencil, Plus, Trash } from './Icons';

interface BoardProps {
  items: Application[];
  onEdit: (item: Application) => void;
  onDelete: (item: Application) => void;
  onMove: (item: Application, status: ApplicationStatus) => void;
  onAdd: (status: ApplicationStatus) => void;
}

export function Board({ items, onEdit, onDelete, onMove, onAdd }: BoardProps) {
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<ApplicationStatus | null>(null);

  function handleDragStart(event: DragEvent<HTMLElement>, item: Application) {
    event.dataTransfer.setData('text/plain', item.id);
    event.dataTransfer.effectAllowed = 'move';
    setDragging(item.id);
  }

  function handleDrop(event: DragEvent<HTMLElement>, status: ApplicationStatus) {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain');
    const item = items.find((entry) => entry.id === id);
    setDragging(null);
    setOver(null);
    if (item && item.status !== status) onMove(item, status);
  }

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const columnItems = items.filter((item) => item.status === status);
        return (
          <section
            className={`column column-${status.toLowerCase()}${over === status ? ' is-over' : ''}`}
            key={status}
            aria-label={`${STATUS_META[status].label} column`}
            onDragOver={(event) => {
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              if (over !== status) setOver(status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setOver(null);
              }
            }}
            onDrop={(event) => handleDrop(event, status)}
          >
            <header className="column-head">
              <span className={`dot dot-${status.toLowerCase()}`} aria-hidden="true" />
              <h2>{STATUS_META[status].label}</h2>
              <span className="count">{columnItems.length}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => onAdd(status)}
                aria-label={`Add a job in ${STATUS_META[status].label}`}
                title={`Add in ${STATUS_META[status].label}`}
              >
                <Plus size={16} />
              </button>
            </header>

            <ul className="column-list">
              {columnItems.length === 0 && (
                <li className="column-empty">
                  <span>{STATUS_META[status].hint}</span>
                  <button type="button" className="link" onClick={() => onAdd(status)}>
                    Add a job
                  </button>
                </li>
              )}

              {columnItems.map((item) => (
                <li
                  key={item.id}
                  className={`card job${dragging === item.id ? ' is-dragging' : ''}`}
                  draggable
                  onDragStart={(event) => handleDragStart(event, item)}
                  onDragEnd={() => {
                    setDragging(null);
                    setOver(null);
                  }}
                >
                  <div className="job-head">
                    <span
                      className="avatar"
                      aria-hidden="true"
                      style={{
                        background: `linear-gradient(140deg, hsl(${hue(item.company)} 78% 58%), hsl(${hue(item.company) + 40} 82% 46%))`,
                      }}
                    >
                      {initials(item.company)}
                    </span>
                    <div className="job-title">
                      <strong>{item.company}</strong>
                      <span>{item.role}</span>
                    </div>
                    <div className="job-actions">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => onEdit(item)}
                        aria-label={`Edit ${item.role} at ${item.company}`}
                        title="Edit"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn danger"
                        onClick={() => onDelete(item)}
                        aria-label={`Delete ${item.role} at ${item.company}`}
                        title="Delete"
                      >
                        <Trash size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="job-meta">
                    {item.location && (
                      <span>
                        <MapPin size={13} /> {item.location}
                      </span>
                    )}
                    <span className="muted">Applied {timeAgo(item.appliedAt)}</span>
                  </div>

                  {item.notes && <p className="job-notes">{item.notes}</p>}

                  {item.jobUrl && (
                    <div className="job-foot">
                      <a
                        className="link link-icon"
                        href={item.jobUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <LinkIcon size={13} /> Job post
                      </a>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
