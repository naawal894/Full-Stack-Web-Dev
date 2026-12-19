import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import type { Category, RequestStatus, ServiceRequest, User } from '../types';

const statusNames: Record<RequestStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
  CANCELLED: 'Cancelled',
};

type FormAction = 'assign' | 'resolve' | 'reopen' | 'feedback' | 'edit';

function ActionForm({
  action,
  request,
  categories,
  technicians,
  onCancel,
  onComplete,
}: {
  action: FormAction;
  request: ServiceRequest;
  categories: Category[];
  technicians: User[];
  onCancel: () => void;
  onComplete: (action: FormAction, payload: Record<string, unknown>) => Promise<void>;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    let payload: Record<string, unknown> = {};

    if (action === 'assign') payload = { technicianId: Number(form.get('technicianId')) };
    if (action === 'resolve') payload = { resolutionNote: String(form.get('resolutionNote')) };
    if (action === 'reopen') payload = { reason: String(form.get('reason')) };
    if (action === 'feedback') {
      payload = { rating: Number(form.get('rating')), comment: String(form.get('comment') || '') };
    }
    if (action === 'edit') {
      payload = {
        title: String(form.get('title')),
        description: String(form.get('description')),
        categoryId: Number(form.get('categoryId')),
        building: String(form.get('building')),
        room: String(form.get('room')),
        priority: String(form.get('priority')),
      };
    }

    try {
      await onComplete(action, payload);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'The action could not be completed.');
    } finally {
      setBusy(false);
    }
  }

  const headings: Record<FormAction, string> = {
    assign: 'Choose a technician',
    resolve: 'Wrap up the work',
    reopen: 'Reopen this request',
    feedback: 'How did we do?',
    edit: 'Update request details',
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}>
      <section aria-labelledby="action-title" aria-modal="true" className="modal-card action-modal" role="dialog">
        <button aria-label="Close form" className="modal-close" onClick={onCancel} type="button">×</button>
        <p className="eyebrow">REQUEST FF-{String(request.id).padStart(4, '0')}</p>
        <h2 id="action-title">{headings[action]}</h2>
        <p className="modal-intro">{request.title}</p>
        <form className="form-stack" onSubmit={submit}>
          {action === 'assign' && (
            <label className="field">
              <span>Technician</span>
              <select defaultValue="" name="technicianId" required>
                <option disabled value="">Select a technician</option>
                {technicians
                  .filter((tech) => tech.supportedCategoryIds?.includes(request.categoryId))
                  .map((tech) => <option key={tech.id} value={tech.id}>{tech.fullName}</option>)}
              </select>
            </label>
          )}
          {action === 'resolve' && (
            <label className="field">
              <span>What was done?</span>
              <textarea maxLength={1000} minLength={20} name="resolutionNote" placeholder="Share a helpful note for the requester…" required rows={4} />
            </label>
          )}
          {action === 'reopen' && (
            <label className="field">
              <span>What still needs attention?</span>
              <textarea maxLength={500} minLength={5} name="reason" placeholder="Tell the service team what remains unresolved…" required rows={3} />
            </label>
          )}
          {action === 'feedback' && (
            <>
              <label className="field">
                <span>Your rating</span>
                <select defaultValue="5" name="rating">
                  {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} {rating === 1 ? 'star' : 'stars'}</option>)}
                </select>
              </label>
              <label className="field">
                <span>A note, if you like</span>
                <textarea maxLength={500} name="comment" placeholder="Anything you’d like the team to know?" rows={3} />
              </label>
            </>
          )}
          {action === 'edit' && (
            <>
              <label className="field">
                <span>Short title</span>
                <input defaultValue={request.title} maxLength={100} minLength={5} name="title" required />
              </label>
              <label className="field">
                <span>Description</span>
                <textarea defaultValue={request.description} maxLength={1000} minLength={20} name="description" required rows={3} />
              </label>
              <div className="field-row">
                <label className="field">
                  <span>Service area</span>
                  <select defaultValue={request.categoryId} name="categoryId" required>
                    {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                  </select>
                </label>
                <label className="field">
                  <span>Priority</span>
                  <select defaultValue={request.priority} name="priority">
                    <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option>
                  </select>
                </label>
              </div>
              <div className="field-row">
                <label className="field">
                  <span>Building</span>
                  <input defaultValue={request.building} maxLength={80} minLength={2} name="building" required />
                </label>
                <label className="field">
                  <span>Room / area</span>
                  <input defaultValue={request.room} maxLength={30} name="room" required />
                </label>
              </div>
            </>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="modal-actions">
            <button className="button button-quiet" onClick={onCancel} type="button">Cancel</button>
            <button className="button button-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Confirm'} <span aria-hidden="true">↗</span></button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function RequestDetailPage() {
  const { id } = useParams();
  const requestId = Number(id);
  const { auth, signOut } = useAuth();
  const user = auth!.user;
  const navigate = useNavigate();
  const [request, setRequest] = useState<ServiceRequest | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [technicians, setTechnicians] = useState<User[]>([]);
  const [formAction, setFormAction] = useState<FormAction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      api.request(requestId),
      api.categories(),
      user.role === 'DISPATCHER' ? api.technicians() : Promise.resolve([] as User[]),
    ])
      .then(([nextRequest, nextCategories, nextTechnicians]) => {
        if (!active) return;
        setRequest(nextRequest);
        setCategories(nextCategories);
        setTechnicians(nextTechnicians);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : 'Could not load this request.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [requestId, refreshKey, user.role]);

  async function performAction(action: string, data?: Record<string, unknown>) {
    setError('');
    setSuccess('');
    if (action === 'edit') {
      await api.updateRequest(requestId, data ?? {});
    } else {
      await api.action(requestId, action, data);
    }
    setFormAction(null);
    setSuccess('Request updated. The latest status is shown below.');
    setRefreshKey((key) => key + 1);
  }

  async function performFormAction(action: FormAction, payload: Record<string, unknown>) {
    await performAction(action, payload);
  }

  const isRequester = user.role === 'REQUESTER' && request?.requesterId === user.id;
  const isTechnician = user.role === 'TECHNICIAN' && request?.assignedTechnicianId === user.id;
  const categoryName = categories.find((category) => category.id === request?.categoryId)?.name ?? 'Service';

  function exit() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/"><span className="brand-mark">f.</span><span>fixflow</span></Link>
        <div className="side-label">WORKSPACE</div>
        <Link className="side-link" to="/"><span className="nav-glyph">◫</span><span>Back to requests</span></Link>
        <div className="sidebar-lower">
          <div className="side-label">YOUR SPACE</div>
          <div className="space-card"><span className="space-icon">✳</span><div><strong>Campus services</strong><small>Air University</small></div></div>
          <div className="profile-block"><span className="avatar">{user.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><span className="profile-copy"><strong>{user.fullName}</strong><small>{user.role.toLowerCase()}</small></span><button aria-label="Sign out" className="icon-button" onClick={exit} title="Sign out">↗</button></div>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <div className="breadcrumb"><Link to="/">Workspace</Link><span>/</span><strong>Request details</strong></div>
          <div className="topbar-right"><span className="live-status"><span /> Service desk online</span></div>
        </header>
        <div className="page-content detail-content">
          <Link className="back-link" to="/">← Back to {user.role === 'DISPATCHER' ? 'service desk' : 'requests'}</Link>
          {loading ? <div className="empty-state"><span className="loader" /> Loading request…</div> : error && !request ? (
            <div className="notice notice-error" role="alert">{error}<button className="text-button" onClick={() => setRefreshKey((key) => key + 1)}>Try again</button></div>
          ) : request && (
            <>
              <div className="detail-heading">
                <div>
                  <p className="eyebrow">REQUEST FF-{String(request.id).padStart(4, '0')} <span>·</span> {categoryName.toUpperCase()}</p>
                  <h1>{request.title}</h1>
                  <p className="welcome-caption">{request.building}, {request.room} <i>·</i> Sent {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(request.createdAt))}</p>
                </div>
                <span className={`status-pill status-${request.status.toLowerCase().replace('_', '-')}`}><span />{statusNames[request.status]}</span>
              </div>
              {error && <div className="notice notice-error" role="alert">{error}</div>}
              {success && <div className="notice notice-success" role="status">{success}</div>}
              <div className="detail-grid">
                <section className="detail-card request-description">
                  <div className="card-kicker">THE DETAILS <span className={`priority-label priority-${request.priority.toLowerCase()}`}>{request.priority} PRIORITY</span></div>
                  <p>{request.description}</p>
                  {request.resolutionNote && (
                    <div className="resolution-note"><span className="note-check">✓</span><div><strong>Resolution note</strong><p>{request.resolutionNote}</p></div></div>
                  )}
                  {request.assignedTechnician && (
                    <div className="assigned-person"><span className="avatar">{request.assignedTechnician.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><div><small>LOOKING AFTER THIS</small><strong>{request.assignedTechnician.fullName}</strong></div></div>
                  )}
                </section>
                <section className="detail-card timeline-card">
                  <div className="card-kicker">A LITTLE PROGRESS</div>
                  <div className="timeline">
                    {(request.history ?? []).map((entry, index) => (
                      <div className="timeline-item" key={entry.id}>
                        <span className={`timeline-dot ${index === 0 ? 'timeline-first' : ''}`} />
                        <div>
                          <strong>{statusNames[entry.newStatus]}</strong>
                          <p>{entry.note || 'Request status updated'}</p>
                          <time>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(entry.timestamp))}</time>
                        </div>
                      </div>
                    ))}
                    {(request.history ?? []).length === 0 && <p className="muted-copy">Updates will appear here as work progresses.</p>}
                  </div>
                </section>
              </div>
              <section className="detail-card action-card">
                <div><p className="eyebrow">NEXT STEP</p><h2>{request.status === 'CLOSED' || request.status === 'CANCELLED' ? 'All caught up.' : 'Keep things moving.'}</h2><p className="muted-copy">{request.status === 'OPEN' ? 'This request is with the campus service desk.' : request.status === 'RESOLVED' ? 'Take a look and let us know if everything is sorted.' : 'Your update will be shared with everyone involved.'}</p></div>
                <div className="action-buttons">
                  {user.role === 'DISPATCHER' && request.status === 'OPEN' && <button className="button button-primary" onClick={() => setFormAction('assign')}>Assign technician <span>↗</span></button>}
                  {isTechnician && request.status === 'ASSIGNED' && <button className="button button-primary" onClick={() => void performAction('start').catch((actionError: Error) => setError(actionError.message))}>Start work <span>↗</span></button>}
                  {isTechnician && request.status === 'IN_PROGRESS' && <button className="button button-primary" onClick={() => setFormAction('resolve')}>Mark resolved <span>↗</span></button>}
                  {isRequester && request.status === 'OPEN' && <button className="button button-secondary" onClick={() => setFormAction('edit')}>Edit request</button>}
                  {isRequester && request.status === 'OPEN' && <button className="button button-secondary" onClick={() => void performAction('cancel').catch((actionError: Error) => setError(actionError.message))}>Cancel request</button>}
                  {isRequester && request.status === 'RESOLVED' && <>
                    <button className="button button-secondary" onClick={() => setFormAction('reopen')}>Still needs work?</button>
                    <button className="button button-primary" onClick={() => void performAction('close').catch((actionError: Error) => setError(actionError.message))}>Looks good, close it <span>↗</span></button>
                  </>}
                  {isRequester && request.status === 'CLOSED' && request.assignedTechnicianId && !request.feedbackSubmitted && <button className="button button-secondary" onClick={() => setFormAction('feedback')}>Leave feedback</button>}
                  {isRequester && request.feedbackSubmitted && <p className="feedback-thanks">Thanks for sharing your feedback.</p>}
                </div>
              </section>
            </>
          )}
          <footer className="page-footer"><span>FIXFLOW <i>·</i> CAMPUS SERVICES</span><span>Made for better campus days.</span></footer>
        </div>
      </main>
      {formAction && request && <ActionForm action={formAction} categories={categories} onCancel={() => setFormAction(null)} onComplete={performFormAction} request={request} technicians={technicians} />}
    </div>
  );
}
