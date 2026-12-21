import { useEffect, useState } from 'react';
import { fetchGitHubRepo } from '../services/githubApi';

function MetricBar({ label, valA, valB, nameA, nameB }) {
  const max = Math.max(valA, valB, 1);
  const pctA = Math.round((valA / max) * 100);
  const pctB = Math.round((valB / max) * 100);

  return (
    <div style={{ marginBottom: 16 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: 13,
          marginBottom: 6,
        }}
      >
        <span>
          {nameA}: <strong>{valA.toLocaleString()}</strong>
        </span>
        <span style={{ color: 'var(--muted)', textTransform: 'uppercase', fontSize: 11 }}>
          {label}
        </span>
        <span>
          {nameB}: <strong>{valB.toLocaleString()}</strong>
        </span>
      </div>
      <div className="grid-2" style={{ gap: 8 }}>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pctA}%` }} />
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{
              width: `${pctB}%`,
              background: 'linear-gradient(90deg, #22d3ee, #10b981)',
            }}
          />
        </div>
      </div>
    </div>
  );
}

export default function ComparePage() {
  const [repoAInput, setRepoAInput] = useState('facebook/react');
  const [repoBInput, setRepoBInput] = useState('vuejs/core');
  const [repoA, setRepoA] = useState(null);
  const [repoB, setRepoB] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runCompare = async (a = repoAInput, b = repoBInput) => {
    setLoading(true);
    setError('');
    try {
      const [resA, resB] = await Promise.all([
        fetchGitHubRepo(a),
        fetchGitHubRepo(b),
      ]);
      setRepoA(resA);
      setRepoB(resB);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runCompare('facebook/react', 'vuejs/core');
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    runCompare();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Repo Battle & Comparison</h1>
          <p className="page-desc">
            Compare any two live GitHub repositories side-by-side via GitHub
            REST API
          </p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="grid-2" style={{ marginBottom: 12 }}>
            <input
              className="input"
              value={repoAInput}
              onChange={(e) => setRepoAInput(e.target.value)}
              placeholder="Repo A (owner/repo)"
            />
            <input
              className="input"
              value={repoBInput}
              onChange={(e) => setRepoBInput(e.target.value)}
              placeholder="Repo B (owner/repo)"
            />
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? 'Comparing...' : 'Compare Repositories'}
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setRepoAInput('nestjs/nest');
                setRepoBInput('expressjs/express');
                runCompare('nestjs/nest', 'expressjs/express');
              }}
            >
              NestJS vs Express
            </button>
            <button
              type="button"
              className="chip"
              onClick={() => {
                setRepoAInput('vitejs/vite');
                setRepoBInput('webpack/webpack');
                runCompare('vitejs/vite', 'webpack/webpack');
              }}
            >
              Vite vs Webpack
            </button>
          </div>
        </form>
      </div>

      {error && <div className="error-box">{error}</div>}

      {repoA && repoB && (
        <>
          <div className="grid-2">
            {[repoA, repoB].map((r) => (
              <div className="card" key={r.id}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <h2 style={{ fontSize: 18 }}>{r.full_name}</h2>
                  <span className="badge badge-indigo">
                    {r.language || 'N/A'}
                  </span>
                </div>
                <p
                  style={{
                    color: 'var(--muted)',
                    fontSize: 13,
                    margin: '8px 0 12px',
                  }}
                >
                  {r.description}
                </p>
                <div className="chip-row">
                  <span className="badge badge-green">
                    License: {r.license?.spdx_id || 'None'}
                  </span>
                  <span className="badge badge-cyan">
                    Branch: {r.default_branch}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="card">
            <h3 style={{ fontSize: 16, marginBottom: 16 }}>
              Head-to-Head Metrics
            </h3>
            <MetricBar
              label="Stars"
              valA={repoA.stargazers_count}
              valB={repoB.stargazers_count}
              nameA={repoA.name}
              nameB={repoB.name}
            />
            <MetricBar
              label="Forks"
              valA={repoA.forks_count}
              valB={repoB.forks_count}
              nameA={repoA.name}
              nameB={repoB.name}
            />
            <MetricBar
              label="Open Issues"
              valA={repoA.open_issues_count}
              valB={repoB.open_issues_count}
              nameA={repoA.name}
              nameB={repoB.name}
            />
            <MetricBar
              label="Watchers"
              valA={repoA.subscribers_count || repoA.watchers_count}
              valB={repoB.subscribers_count || repoB.watchers_count}
              nameA={repoA.name}
              nameB={repoB.name}
            />
          </div>
        </>
      )}
    </div>
  );
}
