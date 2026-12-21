import { useEffect, useState } from 'react';
import { fetchGitHubProfile } from '../services/githubApi';
import { useApp } from '../context/AppContext';

const QUICK_PROFILES = ['gaearon', 'yyx990803', 'torvalds', 'sindresorhus'];

export default function ExplorerPage() {
  const { role, shortlist, addCandidate, addGoal } = useApp();
  const [query, setQuery] = useState('gaearon');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const loadUser = async (username) => {
    setLoading(true);
    setError('');
    setToast('');
    try {
      const result = await fetchGitHubProfile(username);
      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUser('gaearon');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadUser(query);
  };

  const handleSaveCandidate = () => {
    if (!data) return;
    const { profile, repos } = data;
    const exists = shortlist.some(
      (c) => c.username.toLowerCase() === profile.login.toLowerCase(),
    );
    if (exists) {
      setToast(`${profile.login} is already in your Shortlist.`);
      return;
    }
    const primaryLang =
      repos.find((r) => r.language)?.language || 'JavaScript';
    addCandidate({
      username: profile.login,
      name: profile.name || profile.login,
      language: primaryLang,
      followers: profile.followers,
      status: 'Bookmarked',
      priority: 'High',
      notes: profile.bio || 'Added directly from GitHub Radar.',
    });
    setToast(`Saved ${profile.login} to Recruiter Shortlist!`);
  };

  const handleAddRepoGoal = (repo) => {
    addGoal({
      title: `Explore ${repo.name}`,
      repo: repo.full_name,
      language: repo.language || 'JavaScript',
      status: 'To Learn',
      targetDate: '2026-12-30',
      notes: repo.description || 'Added from GitHub Radar.',
    });
    setToast(`Added "${repo.full_name}" to Developer Roadmap!`);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">GitHub Radar</h1>
          <p className="page-desc">
            Live GitHub REST API search — active role:{' '}
            <span className="badge badge-indigo">{role}</span>
          </p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 10 }}>
          <input
            className="input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter GitHub username (e.g. gaearon, torvalds)..."
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search API'}
          </button>
        </form>
        <div className="chip-row">
          {QUICK_PROFILES.map((user) => (
            <button
              key={user}
              type="button"
              className="chip"
              onClick={() => {
                setQuery(user);
                loadUser(user);
              }}
            >
              @{user}
            </button>
          ))}
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
      {error && <div className="error-box">{error}</div>}

      {data && (
        <>
          <div className="card">
            <div className="profile-banner">
              <img
                src={data.profile.avatar_url}
                alt={data.profile.login}
                className="avatar"
              />
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <h2 style={{ fontSize: 20 }}>
                    {data.profile.name || data.profile.login}
                  </h2>
                  <span className="badge badge-cyan">
                    @{data.profile.login}
                  </span>
                  {data.profile.location && (
                    <span className="badge badge-indigo">
                      {data.profile.location}
                    </span>
                  )}
                </div>
                <p style={{ color: 'var(--muted)', marginTop: 6, fontSize: 14 }}>
                  {data.profile.bio || 'No public bio provided.'}
                </p>
                <div className="chip-row" style={{ marginTop: 12 }}>
                  <span className="badge badge-green">
                    Followers: {data.profile.followers.toLocaleString()}
                  </span>
                  <span className="badge badge-amber">
                    Public Repos: {data.profile.public_repos}
                  </span>
                  <span className="badge badge-indigo">
                    Following: {data.profile.following}
                  </span>
                </div>
              </div>
              <button
                className="btn btn-primary"
                onClick={handleSaveCandidate}
              >
                + Save to Shortlist
              </button>
            </div>
          </div>

          <h3 style={{ marginBottom: 12, fontSize: 16 }}>
            Top Starred Repositories
          </h3>
          <div className="grid-2">
            {data.repos.map((repo) => (
              <div className="card" key={repo.id} style={{ marginBottom: 0 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: 15 }}>{repo.name}</strong>
                  {repo.language && (
                    <span className="badge badge-indigo">{repo.language}</span>
                  )}
                </div>
                <p
                  style={{
                    color: 'var(--muted)',
                    fontSize: 13,
                    margin: '8px 0 12px',
                    minHeight: 38,
                  }}
                >
                  {repo.description || 'No description available.'}
                </p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div style={{ display: 'flex', gap: 10, fontSize: 12 }}>
                    <span>★ {repo.stargazers_count.toLocaleString()}</span>
                    <span>⑂ {repo.forks_count.toLocaleString()}</span>
                  </div>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleAddRepoGoal(repo)}
                  >
                    + Add to Roadmap
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
