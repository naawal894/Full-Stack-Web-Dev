import { useState } from 'react';
import { useApp } from '../context/AppContext';

const STATUS_BADGE = {
  'To Learn': 'badge-amber',
  'In Progress': 'badge-indigo',
  Mastered: 'badge-green',
};

export default function RoadmapPage() {
  const { roadmap, addGoal, updateGoal, deleteGoal } = useApp();
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    title: '',
    repo: '',
    language: 'TypeScript',
    status: 'To Learn',
    targetDate: '2026-12-30',
    notes: '',
  });

  const masteredCount = roadmap.filter((g) => g.status === 'Mastered').length;
  const pct =
    roadmap.length > 0 ? Math.round((masteredCount / roadmap.length) * 100) : 0;

  const resetForm = () => {
    setEditingId(null);
    setForm({
      title: '',
      repo: '',
      language: 'TypeScript',
      status: 'To Learn',
      targetDate: '2026-12-30',
      notes: '',
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateGoal(editingId, form);
    } else {
      addGoal(form);
    }
    resetForm();
  };

  const startEdit = (goal) => {
    setEditingId(goal.id);
    setForm({
      title: goal.title,
      repo: goal.repo,
      language: goal.language,
      status: goal.status,
      targetDate: goal.targetDate,
      notes: goal.notes,
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Developer Learning Roadmap</h1>
          <p className="page-desc">
            Developer Panel — Create, track, update, and complete open-source
            learning goals
          </p>
        </div>
        <span className="badge badge-green">{pct}% Mastered</span>
      </div>

      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 13,
            marginBottom: 8,
          }}
        >
          <span>Overall Roadmap Completion</span>
          <span>
            {masteredCount} / {roadmap.length} Goals Mastered
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 15, marginBottom: 12 }}>
          {editingId ? 'Update Learning Goal' : 'Create New Learning Goal'}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <input
              className="input"
              placeholder="Goal Title (e.g. Learn React Query) *"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              required
            />
            <input
              className="input"
              placeholder="Linked GitHub Repo (e.g. TanStack/query)"
              value={form.repo}
              onChange={(e) => setForm({ ...form, repo: e.target.value })}
            />
          </div>
          <div className="grid-3" style={{ marginBottom: 12 }}>
            <input
              className="input"
              placeholder="Language / Tech"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value })}
            />
            <select
              className="select"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
            >
              <option value="To Learn">To Learn</option>
              <option value="In Progress">In Progress</option>
              <option value="Mastered">Mastered</option>
            </select>
            <input
              className="input"
              type="date"
              value={form.targetDate}
              onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
            />
          </div>
          <textarea
            className="textarea"
            rows={2}
            placeholder="Study notes or key takeaways..."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            style={{ marginBottom: 12 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" type="submit">
              {editingId ? 'Update Goal' : '+ Add Goal'}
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

      <div className="grid-2">
        {roadmap.map((goal) => (
          <div className="card" key={goal.id} style={{ marginBottom: 0 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 8,
                alignItems: 'flex-start',
              }}
            >
              <div>
                <strong style={{ fontSize: 15 }}>{goal.title}</strong>
                {goal.repo && (
                  <div style={{ color: 'var(--accent)', fontSize: 12, marginTop: 2 }}>
                    {goal.repo}
                  </div>
                )}
              </div>
              <span
                className={`badge ${STATUS_BADGE[goal.status] || 'badge-indigo'}`}
              >
                {goal.status}
              </span>
            </div>
            <p style={{ color: 'var(--muted)', fontSize: 13, margin: '10px 0' }}>
              {goal.notes || 'No notes added.'}
            </p>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span className="badge badge-indigo">{goal.language}</span>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>
                  Due: {goal.targetDate}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {goal.status !== 'Mastered' && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => updateGoal(goal.id, { status: 'Mastered' })}
                  >
                    ✓ Master
                  </button>
                )}
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => startEdit(goal)}
                >
                  Edit
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => deleteGoal(goal.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
