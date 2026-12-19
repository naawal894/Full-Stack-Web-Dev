import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import type {
  Category,
  DashboardData,
  RequestStatus,
  ServiceRequest,
  User,
} from '../types';

const STATUSES: RequestStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
  'CLOSED',
  'CANCELLED',
];

const statusNames: Record<RequestStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  CANCELLED: 'Cancelled',
};

const priorityNames = { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' } as const;

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

interface NewRequestFormProps {
  categories: Category[];
  onClose: () => void;
  onCreated: () => void;
}

function NewRequestForm({ categories, onClose, onCreated }: NewRequestFormProps) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);

    try {
      await api.createRequest({
        title: String(form.get('title')),
        description: String(form.get('description')),
        categoryId: Number(form.get('categoryId')),
        building: String(form.get('building')),
        room: String(form.get('room')),
        priority: String(form.get('priority')),
      });
      onCreated();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to create request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-labelledby="create-title" aria-modal="true" className="modal-card" role="dialog">
        <button aria-label="Close form" className="modal-close" onClick={onClose} type="button">×</button>
        <p className="eyebrow">NEW SERVICE REQUEST</p>
        <h2 id="create-title">What needs a hand?</h2>
        <p className="modal-intro">Tell us a little about the issue. The right team will take it from here.</p>
        <form className="form-stack" onSubmit={submit}>
          <label className="field">
            <span>Short title</span>
            <input maxLength={100} minLength={5} name="title" placeholder="e.g. Projector won't turn on" required />
          </label>
          <label className="field">
            <span>What happened?</span>
            <textarea maxLength={1000} minLength={20} name="description" placeholder="Add enough detail to help us understand the issue…" required rows={3} />
          </label>
          <div className="field-row">
            <label className="field">
              <span>Service area</span>
              <select defaultValue="" name="categoryId" required>
                <option disabled value="">Choose one</option>
                {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Priority</span>
              <select defaultValue="MEDIUM" name="priority">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </label>
          </div>
          <div className="field-row">
            <label className="field">
              <span>Building</span>
              <input maxLength={80} minLength={2} name="building" placeholder="Building name" required />
            </label>
            <label className="field">
              <span>Room / area</span>
              <input maxLength={30} name="room" placeholder="Room number" required />
            </label>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" disabled={busy} type="submit">
            {busy ? 'Sending request…' : 'Send request'} <span aria-hidden="true">↗</span>
          </button>
        </form>
      </section>
    </div>
  );
}

export default function DashboardPage() {
  const { auth, signOut } = useAuth();
  const navigate = useNavigate();
  const user = auth!.user;
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const reload = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter) params.set('status', statusFilter);
    const suffix = params.toString();

    Promise.all([
      api.dashboard(),
      api.categories(),
      api.requests(suffix),
      user.role === 'DISPATCHER' ? api.technicians() : Promise.resolve([] as User[]),
    ])
      .then(([nextDashboard, nextCategories, nextRequests, nextTechnicians]) => {
        if (!active) return;
        setDashboard(nextDashboard);
        setCategories(nextCategories);
        setRequests(nextRequests.items);
        setTechnicians(nextTechnicians);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load FixFlow data.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [refreshKey, search, statusFilter, user.role]);

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );

  const counts =
    dashboard?.systemCounts ??
    dashboard?.requestCounts ??
    dashboard?.assignedJobCounts ??
    {};
  const activeCount =
    user.role === 'TECHNICIAN'
      ? dashboard?.currentWorkload ?? 0
      : (counts.OPEN ?? 0) + (counts.ASSIGNED ?? 0) + (counts.IN_PROGRESS ?? 0);
  const resolvedCount = counts.RESOLVED ?? 0;
  const totalCount =
    user.role === 'DISPATCHER'
      ? Object.values(counts).reduce((sum, count) => sum + (count ?? 0), 0)
      : Object.values(counts).reduce((sum, count) => sum + (count ?? 0), 0);
  const sectionName =
    user.role === 'DISPATCHER'
      ? 'Service desk'
      : user.role === 'TECHNICIAN'
        ? 'My work'
        : 'My requests';

  function exit() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/">
          <span className="brand-mark">f.</span>
          <span>fixflow</span>
        </Link>
        <div className="side-label">WORKSPACE</div>
        <Link className="side-link active" to="/">
          <span className="nav-glyph">◫</span>
          <span>{sectionName}</span>
          <span className="nav-count">{totalCount}</span>
        </Link>
        <div className="sidebar-lower">
          <div className="side-label">YOUR SPACE</div>
          <div className="space-card">
            <span className="space-icon">✳</span>
            <div><strong>Campus services</strong><small>Air University</small></div>
          </div>
          <div className="profile-block">
            <span className="avatar">{initials(user.fullName)}</span>
            <span className="profile-copy"><strong>{user.fullName}</strong><small>{user.role.toLowerCase()}</small></span>
            <button aria-label="Sign out" className="icon-button" onClick={exit} title="Sign out">↗</button>
          </div>
        </div>
      </aside>

      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{sectionName}</strong></div>
          <div className="topbar-right">
            <span className="live-status"><span /> Service desk online</span>
            <span className="avatar avatar-small">{initials(user.fullName)}</span>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">YOUR CAMPUS, IN GOOD HANDS</p>
              <h1>{user.role === 'DISPATCHER' ? 'The service desk' : `Good to see you, ${user.fullName.split(' ')[0]}.`}</h1>
              <p className="welcome-caption">
                {user.role === 'TECHNICIAN'
                  ? 'Here’s what’s on your schedule today.'
                  : user.role === 'DISPATCHER'
                    ? 'A clear view of what needs attention across campus.'
                    : 'Here’s the latest on keeping your campus day running smoothly.'}
              </p>
            </div>
            {user.role === 'REQUESTER' && (
              <button className="button button-primary create-button" onClick={() => setShowCreate(true)}>
                <span className="plus-mark">+</span> New request
              </button>
            )}
          </section>

          {error && (
            <div className="notice notice-error" role="alert">
              <span>{error}</span>
              <button className="text-button" onClick={reload}>Try again</button>
            </div>
          )}

          <section aria-label="Request summary" className="metrics-grid">
            <div className="metric-card metric-highlight">
              <div className="metric-top"><span className="metric-icon">↗</span><span className="metric-period">ALL TIME</span></div>
              <p className="metric-value">{loading ? '—' : totalCount}</p>
              <p className="metric-label">{user.role === 'DISPATCHER' ? 'Requests received' : user.role === 'TECHNICIAN' ? 'Jobs assigned' : 'Requests submitted'}</p>
              <div className="metric-foot"><span className="metric-dot" /> Across your workspace</div>
            </div>
            <div className="metric-card">
              <div className="metric-top"><span className="metric-icon icon-amber">◷</span><span className="metric-period">NEEDS ATTENTION</span></div>
              <p className="metric-value">{loading ? '—' : activeCount}</p>
              <p className="metric-label">{user.role === 'TECHNICIAN' ? 'Active workload' : 'In progress'}</p>
              <div className="metric-foot"><span className="metric-dot dot-amber" /> Open or underway</div>
            </div>
            <div className="metric-card">
              <div className="metric-top"><span className="metric-icon icon-green">✓</span><span className="metric-period">COMPLETED</span></div>
              <p className="metric-value">{loading ? '—' : resolvedCount}</p>
              <p className="metric-label">Resolved</p>
              <div className="metric-foot"><span className="metric-dot dot-green" /> Ready for a final check</div>
            </div>
            <div className="metric-card metric-note">
              <span className="note-spark">✳</span>
              <p className="note-quote">“Well cared for spaces help everyone do their best work.”</p>
              <span className="note-credit">A LITTLE FIXFLOW REMINDER</span>
            </div>
          </section>

          <section className="list-section">
            <div className="section-heading">
              <div>
                <p className="eyebrow">THE LATEST</p>
                <h2>{sectionName}</h2>
              </div>
              <span className="results-count">{requests.length} {requests.length === 1 ? 'request' : 'requests'}</span>
            </div>

            <div className="filter-bar">
              <label className="search-box">
                <span aria-hidden="true">⌕</span>
                <input aria-label="Search requests" onChange={(event) => setSearch(event.target.value)} placeholder="Search by title or location…" value={search} />
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter by status</span>
                <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                  <option value="">All statuses</option>
                  {STATUSES.map((status) => <option key={status} value={status}>{statusNames[status]}</option>)}
                </select>
              </label>
            </div>

            <div className="request-list">
              {loading ? (
                <div className="empty-state"><span className="loader" /> Gathering your latest requests…</div>
              ) : requests.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">✳</span>
                  <strong>{search || statusFilter ? 'Nothing matches just yet' : 'A clear desk is a good start'}</strong>
                  <span>{search || statusFilter ? 'Try adjusting your search or status filter.' : user.role === 'REQUESTER' ? 'When something needs attention, start a request here.' : 'There are no requests to show right now.'}</span>
                  {user.role === 'REQUESTER' && !search && !statusFilter && <button className="button button-secondary" onClick={() => setShowCreate(true)}>Create a request</button>}
                </div>
              ) : (
                requests.map((request) => (
                  <Link className="request-row" key={request.id} to={`/requests/${request.id}`}>
                    <span className={`category-mark category-${request.categoryId % 5}`}>{(categoryNames.get(request.categoryId) || 'S').slice(0, 1)}</span>
                    <span className="request-main">
                      <strong>{request.title}</strong>
                      <span>{categoryNames.get(request.categoryId) || 'Service'} <i>·</i> {request.building}, {request.room}</span>
                    </span>
                    <span className={`status-pill status-${request.status.toLowerCase().replace('_', '-')}`}>
                      <span />{statusNames[request.status]}
                    </span>
                    <span className={`priority-label priority-${request.priority.toLowerCase()}`}>{priorityNames[request.priority]}</span>
                    <span className="request-date">{formatDate(request.createdAt)}</span>
                    <span aria-hidden="true" className="row-arrow">↗</span>
                  </Link>
                ))
              )}
            </div>

            {user.role === 'DISPATCHER' && dashboard?.technicianWorkloads && (
              <section className="team-section">
                <div className="section-heading compact-heading">
                  <div><p className="eyebrow">ON THE GROUND</p><h2>Technician workload</h2></div>
                </div>
                <div className="team-grid">
                  {dashboard.technicianWorkloads.map((tech) => (
                    <div className="team-card" key={tech.technicianId}>
                      <span className="avatar">{initials(tech.fullName)}</span>
                      <div className="team-name"><strong>{tech.fullName}</strong><small>{tech.feedbackCount ? `★ ${tech.averageRating} · ${tech.feedbackCount} reviews` : 'New to FixFlow'}</small></div>
                      <span className="workload-count"><strong>{tech.activeJobs}</strong><small>active</small></span>
                    </div>
                  ))}
                </div>
              </section>
            )}
            {user.role === 'DISPATCHER' && technicians.length > 0 && (
              <span className="sr-only">{technicians.length} technicians available for assignments</span>
            )}
          </section>
          <footer className="page-footer"><span>FIXFLOW <i>·</i> CAMPUS SERVICES</span><span>Made for better campus days.</span></footer>
        </div>
      </main>
      {showCreate && (
        <NewRequestForm
          categories={categories}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            reload();
          }}
        />
      )}
    </div>
  );
}
