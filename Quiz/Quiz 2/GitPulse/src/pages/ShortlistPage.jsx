import { useState } from 'react';
import { useApp } from '../context/AppContext';

const STATUS_BADGE = {
  Bookmarked: 'badge-indigo',
  Contacted: 'badge-amber',
  Interviewing: 'badge-green',
};

const PRIORITY_BADGE = {
  High: 'badge-red',
  Medium: 'badge-amber',
  Low: 'badge-cyan',
};

export default function ShortlistPage() {
  const { shortlist, addCandidate, updateCandidate, deleteCandidate } =
    useApp();

  const [filterStatus, setFilterStatus] = useState('All');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    username: '',
    name: '',
    language: 'TypeScript',
    followers: 0,
    status: 'Bookmarked',
    priority: 'Medium',
    notes: '',
  });

  const resetForm = () => {
    setEditingId(null);
    setForm({
      username: '',
      name: '',
      language: 'TypeScript',
      followers: 0,
      status: 'Bookmarked',
      priority: 'Medium',
      notes: '',
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.name.trim()) return;

    if (editingId) {
      updateCandidate(editingId, {
        ...form,
        followers: Number(form.followers) || 0,
      });
    } else {
      addCandidate({
        ...form,
        followers: Number(form.followers) || 0,
      });
    }
    resetForm();
  };

  const startEdit = (candidate) => {
    setEditingId(candidate.id);
    setForm({
      username: candidate.username,
      name: candidate.name,
      language: candidate.language,
      followers: candidate.followers,
      status: candidate.status,
      priority: candidate.priority,
      notes: candidate.notes,
    });
  };

  const filtered = shortlist.filter((c) => {
    const matchesStatus =
      filterStatus === 'All' || c.status === filterStatus;
    const q = search.toLowerCase();
    const matchesQuery =
      c.name.toLowerCase().includes(q) ||
      c.username.toLowerCase().includes(q) ||
      c.language.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Recruiter Shortlist</h1>
          <p className="page-desc">
            Recruiter Panel — Create, update, filter, and remove candidate
            bookmarks
          </p>
        </div>
        <span className="badge badge-indigo">
          {shortlist.length} Saved Developers
        </span>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>
          {editingId ? 'Edit Candidate' : 'Add Candidate to Shortlist'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="grid-3" style={{ marginBottom: 12 }}>
            <input
              className="input"
              placeholder="GitHub Username *"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Full Name *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Primary Language"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            />
          </div>
          <div className="grid-3" style={{ marginBottom: 12 }}>
            <select
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="Bookmarked">Bookmarked</option>
              <option value="Contacted">Contacted</option>
              <option value="Interviewing">Interviewing</option>
            </select>
            <select
              className="select"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <input
              className="input"
              type="number"
              placeholder="Followers"
              value={form.followers}
              onChange={(e) => setForm({ ...form, followers: e.target.value })}
            />
          </div>
          <textarea
            className="textarea"
            rows={2}
            placeholder="Recruiter evaluation notes..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            style={{ marginBottom: 12 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" type="submit">
              {editingId ? 'Save Changes' : '+ Add Candidate'}
            </button>
            {editingId && (
              <button
                className="btn btn-secondary"
                type="button"
                onClick={resetForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div
          style={{
            display: 'flex',
            gap: 10,
            marginBottom: 14,
            flexWrap: 'wrap',
          }}
        >
          <input
            className="input"
            style={{ maxWidth: 300 }}
            placeholder="Search name, username, language..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="select"
            style={{ maxWidth: 180 }}
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Bookmarked">Bookmarked</option>
            <option value="Contacted">Contacted</option>
            <option value="Interviewing">Interviewing</option>
          </select>
        </div>

        <table className="table">
          <thead>
            <tr>
              <th>Developer</th>
              <th>Stack</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Notes</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.name}</strong>
                  <div style={{ color: 'var(--muted)', fontSize: 12 }}>
                    @{c.username} • {Number(c.followers).toLocaleString()}{' '}
                    followers
                  </div>
                </td>
                <td>
                  <span className="badge badge-indigo">{c.language}</span>
                </td>
                <td>
                  <span
                    className={`badge ${STATUS_BADGE[c.status] || 'badge-indigo'}`}
                  >
                    {c.status}
                  </span>
                </td>
                <td>
                  <span
                    className={`badge ${PRIORITY_BADGE[c.priority] || 'badge-cyan'}`}
                  >
                    {c.priority}
                  </span>
                </td>
                <td style={{ maxWidth: 260, color: 'var(--muted)' }}>
                  {c.notes}
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => startEdit(c)}
                    >
                      Edit
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => deleteCandidate(c.id)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} style={{ color: 'var(--muted)' }}>
                  No candidates match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
