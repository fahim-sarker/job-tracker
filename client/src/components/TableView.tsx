import { formatDay, formatSalary, hue, initials } from '../lib/format';
import { STATUS_META } from '../lib/types';
import type { Application } from '../lib/types';
import { LinkIcon, Pencil, Trash } from './Icons';

interface TableViewProps {
  items: Application[];
  onEdit: (item: Application) => void;
  onDelete: (item: Application) => void;
}

export function TableView({ items, onEdit, onDelete }: TableViewProps) {
  return (
    <div className="card table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Company</th>
            <th scope="col">Role</th>
            <th scope="col">Status</th>
            <th scope="col">Location</th>
            <th scope="col" className="num">
              Salary
            </th>
            <th scope="col">Applied</th>
            <th scope="col">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>
                <div className="cell-company">
                  <span
                    className="avatar avatar-sm"
                    aria-hidden="true"
                    style={{
                      background: `linear-gradient(140deg, hsl(${hue(item.company)} 78% 58%), hsl(${hue(item.company) + 40} 82% 46%))`,
                    }}
                  >
                    {initials(item.company)}
                  </span>
                  <span>{item.company}</span>
                </div>
              </td>
              <td>{item.role}</td>
              <td>
                <span className={`pill pill-${item.status.toLowerCase()}`}>
                  {STATUS_META[item.status].label}
                </span>
              </td>
              <td className="muted">{item.location ?? '—'}</td>
              <td className="num muted">
                {item.salary === null ? '—' : formatSalary(item.salary)}
              </td>
              <td className="muted">{formatDay(item.appliedAt)}</td>
              <td>
                <div className="row-actions">
                  {item.jobUrl && (
                    <a
                      className="icon-btn"
                      href={item.jobUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open the job post for ${item.role} at ${item.company}`}
                      title="Open job post"
                    >
                      <LinkIcon size={15} />
                    </a>
                  )}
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
