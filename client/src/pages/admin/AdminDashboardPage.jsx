import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client.js';
import EmptyState from '../../components/EmptyState.jsx';

/** Five real counts from /admin/dashboard — no invented metrics. */
export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    client
      .get('/admin/dashboard')
      .then((res) => {
        if (!cancelled) setStats(res.data);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadError) {
    return <EmptyState title="The dashboard could not be loaded." hint={loadError} />;
  }

  if (!stats) {
    return (
      <div aria-busy="true" aria-label="Loading dashboard">
        <div className="stat-strip">
          {[0, 1, 2, 3, 4].map((key) => (
            <div key={key} className="stat">
              <div className="skeleton" style={{ height: '1.6rem', width: '3rem' }} />
              <div className="skeleton" style={{ height: '0.8rem', width: '5rem' }} />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <section aria-labelledby="dashboard-title">
      <div className="admin-head">
        <h1 id="dashboard-title" className="admin-head__title">
          The programme at a glance
        </h1>
        <div className="admin-head__actions">
          <Link className="btn" to="/admin/nominations?status=pending">
            Review pending →
          </Link>
        </div>
      </div>

      <div className="stat-strip tnum">
        <div className="stat">
          <span className="stat__value">{stats.totalUsers}</span>
          <span className="stat__label">Registered users</span>
        </div>
        <div className="stat stat--accent">
          <span className="stat__value">{stats.totalNominations}</span>
          <span className="stat__label">Total nominations</span>
        </div>
        <div className="stat">
          <span className="stat__value">{stats.pendingNominations}</span>
          <span className="stat__label">Pending review</span>
        </div>
        <div className="stat stat--success">
          <span className="stat__value">{stats.acceptedNominations}</span>
          <span className="stat__label">Accepted</span>
        </div>
        <div className="stat stat--error">
          <span className="stat__value">{stats.rejectedNominations}</span>
          <span className="stat__label">Rejected</span>
        </div>
      </div>

      <section className="admin-links" aria-labelledby="admin-links-title">
        <h2 id="admin-links-title" className="admin-links__title">
          Continue
        </h2>

        <Link className="admin-link" to="/admin/nominations?status=pending">
          <span className="admin-link__index tnum">01</span>
          <span className="admin-link__main">
            <span className="admin-link__title">Review the queue</span>
            <span className="admin-link__meta">
              {stats.pendingNominations} nomination
              {stats.pendingNominations === 1 ? '' : 's'} waiting for a decision
            </span>
          </span>
          <span className="admin-link__arrow" aria-hidden="true">
            ↗
          </span>
        </Link>

        <Link className="admin-link" to="/admin/awards">
          <span className="admin-link__index tnum">02</span>
          <span className="admin-link__main">
            <span className="admin-link__title">Tend the catalogue</span>
            <span className="admin-link__meta">
              Age groups, eligibility, and public visibility
            </span>
          </span>
          <span className="admin-link__arrow" aria-hidden="true">
            ↗
          </span>
        </Link>

        <Link className="admin-link" to="/admin/users">
          <span className="admin-link__index tnum">03</span>
          <span className="admin-link__main">
            <span className="admin-link__title">Read the register</span>
            <span className="admin-link__meta">
              {stats.totalUsers} registered account
              {stats.totalUsers === 1 ? '' : 's'}
            </span>
          </span>
          <span className="admin-link__arrow" aria-hidden="true">
            ↗
          </span>
        </Link>
      </section>
    </section>
  );
}
