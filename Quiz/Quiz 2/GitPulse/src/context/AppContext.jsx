import { createContext, useContext, useEffect, useState } from 'react';

const AppContext = createContext(null);

const INITIAL_SHORTLIST = [
  {
    id: 1,
    username: 'gaearon',
    name: 'Dan Abramov',
    language: 'JavaScript',
    followers: 86000,
    status: 'Interviewing',
    priority: 'High',
    notes: 'Core React contributor; strong frontend architecture background.',
  },
  {
    id: 2,
    username: 'yyx990803',
    name: 'Evan You',
    language: 'TypeScript',
    followers: 99000,
    status: 'Bookmarked',
    priority: 'High',
    notes: 'Creator of Vue.js and Vite build tooling.',
  },
  {
    id: 3,
    username: 'sindresorhus',
    name: 'Sindre Sorhus',
    language: 'Swift',
    followers: 68000,
    status: 'Contacted',
    priority: 'Medium',
    notes: 'Maintainer of 1000+ open-source npm packages.',
  },
];

const INITIAL_ROADMAP = [
  {
    id: 1,
    title: 'Master React Server Components & Hooks',
    repo: 'facebook/react',
    language: 'JavaScript',
    status: 'In Progress',
    targetDate: '2026-12-28',
    notes: 'Review fiber architecture and concurrent rendering docs.',
  },
  {
    id: 2,
    title: 'Build Custom Vite Plugin',
    repo: 'vitejs/vite',
    language: 'TypeScript',
    status: 'To Learn',
    targetDate: '2027-01-10',
    notes: 'Study Rollup plugin hooks and HMR pipeline.',
  },
  {
    id: 3,
    title: 'TypeORM QueryBuilder & Transactions',
    repo: 'typeorm/typeorm',
    language: 'TypeScript',
    status: 'Mastered',
    targetDate: '2026-12-10',
    notes: 'Completed pessimistic locking and migrations lab.',
  },
];

function loadStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
  const [role, setRole] = useState(() => loadStorage('gp_role', 'Recruiter'));
  const [shortlist, setShortlist] = useState(() =>
    loadStorage('gp_shortlist', INITIAL_SHORTLIST),
  );
  const [roadmap, setRoadmap] = useState(() =>
    loadStorage('gp_roadmap', INITIAL_ROADMAP),
  );

  useEffect(() => {
    localStorage.setItem('gp_role', JSON.stringify(role));
  }, [role]);

  useEffect(() => {
    localStorage.setItem('gp_shortlist', JSON.stringify(shortlist));
  }, [shortlist]);

  useEffect(() => {
    localStorage.setItem('gp_roadmap', JSON.stringify(roadmap));
  }, [roadmap]);

  // Recruiter Shortlist CRUD
  const addCandidate = (candidate) => {
    setShortlist((prev) => [
      { ...candidate, id: Date.now() },
      ...prev,
    ]);
  };

  const updateCandidate = (id, updates) => {
    setShortlist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  };

  const deleteCandidate = (id) => {
    setShortlist((prev) => prev.filter((item) => item.id !== id));
  };

  // Developer Roadmap CRUD
  const addGoal = (goal) => {
    setRoadmap((prev) => [{ ...goal, id: Date.now() }, ...prev]);
  };

  const updateGoal = (id, updates) => {
    setRoadmap((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  };

  const deleteGoal = (id) => {
    setRoadmap((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        role,
        setRole,
        shortlist,
        addCandidate,
        updateCandidate,
        deleteCandidate,
        roadmap,
        addGoal,
        updateGoal,
        deleteGoal,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
