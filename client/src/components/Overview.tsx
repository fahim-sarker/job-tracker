import { useMemo } from 'react';
import type { Application } from '../lib/types';
import { Inbox, Target, Trend, Trophy } from './Icons';

interface OverviewProps {
  items: Application[];
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function Overview({ items }: OverviewProps) {
  const stats = useMemo(() => {
    const total = items.length;
    const interviews = items.filter((item) => item.status === 'INTERVIEW').length;
    const offers = items.filter((item) => item.status === 'OFFER').length;
    const active = items.filter(
      (item) => item.status === 'APPLIED' || item.status === 'INTERVIEW',
    ).length;
    const responseRate =
      total === 0 ? 0 : Math.round(((interviews + offers) / total) * 100);

    const now = new Date();
    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return {
        key: monthKey(date),
        label: date.toLocaleString(undefined, { month: 'short' }),
      };
    }).map((month) => ({
      ...month,
      count: items.filter((item) => monthKey(new Date(item.appliedAt)) === month.key)
        .length,
    }));
    const peak = Math.max(1, ...months.map((month) => month.count));

    return { total, interviews, offers, active, responseRate, months, peak };
  }, [items]);

  const cards = [
    {
      label: 'Total tracked',
      value: stats.total,
      note: 'all time',
      icon: <Inbox size={18} />,
      tone: 'violet',
    },
    {
      label: 'In progress',
      value: stats.active,
      note: 'waiting or talking',
      icon: <Target size={18} />,
      tone: 'blue',
    },
    {
      label: 'Interviews',
      value: stats.interviews,
      note: 'live conversations',
      icon: <Trend size={18} />,
      tone: 'amber',
    },
    {
      label: 'Offers',
      value: stats.offers,
      note: `${stats.responseRate}% response rate`,
      icon: <Trophy size={18} />,
      tone: 'green',
    },
  ];

  return (
    <section className="overview" aria-label="Pipeline overview">
      <div className="stat-grid">
        {cards.map((card) => (
          <article className={`card stat stat-${card.tone}`} key={card.label}>
            <div className="stat-head">
              <span className="stat-icon">{card.icon}</span>
              <span className="stat-label">{card.label}</span>
            </div>
            <p className="stat-value">{card.value}</p>
            <p className="stat-note">{card.note}</p>
          </article>
        ))}
      </div>

      <article className="card chart">
        <div className="chart-head">
          <div>
            <h2>Last 6 months</h2>
            <p className="muted small">Applications you sent</p>
          </div>
          <span className="pill pill-quiet">{stats.total} total</span>
        </div>

        <div className="bars" role="img" aria-label="Applications per month">
          {stats.months.map((month) => (
            <div className="bar-slot" key={month.key}>
              <span className="bar-value">{month.count}</span>
              <div
                className="bar"
                style={{
                  height: `${Math.max(6, (month.count / stats.peak) * 100)}%`,
                }}
              />
              <span className="bar-label">{month.label}</span>
            </div>
          ))}
        </div>
      </article>
    </section>
  );
}
