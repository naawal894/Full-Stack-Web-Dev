import { useApp } from '../context/AppContext';

export default function InsightsPage() {
  const { role, shortlist, roadmap } = useApp();

  const langMap = {};
  for (const item of [...shortlist, ...roadmap]) {
    const lang = item.language || 'Other';
    langMap[lang] = (langMap[lang] || 0) + 1;
  }
  const langEntries = Object.entries(langMap).sort((a, b) => b[1] - a[1]);
  const maxLang = Math.max(...langEntries.map(([, count]) => count), 1);

  const interviewingCount = shortlist.filter(
    (c) => c.status === 'Interviewing',
  ).length;
  const masteredCount = roadmap.filter((g) => g.status === 'Mastered').length;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tech Stack & Insights</h1>
          <p className="page-desc">
            Aggregated analytics across Recruiter Shortlist and Developer
            Roadmap (Active: {role})
          </p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">Shortlisted Devs</div>
          <div className="stat-value">{shortlist.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Interviewing</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            {interviewingCount}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Roadmap Goals</div>
          <div className="stat-value">{roadmap.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Mastered Skills</div>
          <div className="stat-value" style={{ color: 'var(--accent)' }}>
            {masteredCount}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>
            Language Distribution
          </h3>
          {langEntries.map(([lang, count]) => (
            <div key={lang} style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                  marginBottom: 4,
                }}
              >
                <span>{lang}</span>
                <strong>{count} items</strong>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.round((count / maxLang) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 16, marginBottom: 14 }}>
            Role Activity Summary
          </h3>
          <p style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 12 }}>
            GitPulse combines live GitHub API discovery with two persistent
            role workspaces:
          </p>
          <ul
            style={{
              paddingLeft: 18,
              color: 'var(--text)',
              fontSize: 13,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <li>
              <strong>Recruiter Role:</strong> Discover talent on GitHub Radar
              and manage candidate pipelines in Shortlist.
            </li>
            <li>
              <strong>Developer Role:</strong> Bookmark repositories as study
              goals and track completion in Learning Roadmap.
            </li>
            <li>
              <strong>Repo Battle:</strong> Compare real-time repository health
              and popularity metrics before adopting a library.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
