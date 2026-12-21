import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import ExplorerPage from './pages/ExplorerPage';
import ShortlistPage from './pages/ShortlistPage';
import RoadmapPage from './pages/RoadmapPage';
import ComparePage from './pages/ComparePage';
import InsightsPage from './pages/InsightsPage';

function Shell() {
  const { role, setRole, shortlist, roadmap } = useApp();

  return (
    <div className="layout">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <div className="brand-logo">GP</div>
            <div>
              <div className="brand-title">GitPulse</div>
              <div className="brand-sub">Open-Source Radar</div>
            </div>
          </div>

          <div className="role-box">
            <div className="role-label">Active Role Panel</div>
            <div className="role-toggle">
              <button
                type="button"
                className={`role-btn ${role === 'Recruiter' ? 'active' : ''}`}
                onClick={() => setRole('Recruiter')}
              >
                Recruiter
              </button>
              <button
                type="button"
                className={`role-btn ${role === 'Developer' ? 'active' : ''}`}
                onClick={() => setRole('Developer')}
              >
                Developer
              </button>
            </div>
          </div>

          <nav className="nav">
            <NavLink to="/" end className="nav-link">
              <span>1. GitHub Radar</span>
              <span className="nav-badge">API</span>
            </NavLink>
            <NavLink to="/shortlist" className="nav-link">
              <span>2. Shortlist</span>
              <span className="nav-badge">{shortlist.length}</span>
            </NavLink>
            <NavLink to="/roadmap" className="nav-link">
              <span>3. Roadmap</span>
              <span className="nav-badge">{roadmap.length}</span>
            </NavLink>
            <NavLink to="/compare" className="nav-link">
              <span>4. Repo Battle</span>
              <span className="nav-badge">VS</span>
            </NavLink>
            <NavLink to="/insights" className="nav-link">
              <span>5. Insights</span>
              <span className="nav-badge">Stats</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div>Abdul Moeez • 241804</div>
          <div>CS-301L • Air University</div>
        </div>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/" element={<ExplorerPage />} />
          <Route path="/shortlist" element={<ShortlistPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/insights" element={<InsightsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Shell />
      </BrowserRouter>
    </AppProvider>
  );
}
