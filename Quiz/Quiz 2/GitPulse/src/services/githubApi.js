const BASE_URL = 'https://api.github.com';

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github.v3+json',
    },
  });

  if (res.status === 404) {
    throw new Error('GitHub user or repository not found (404).');
  }
  if (res.status === 403) {
    throw new Error(
      'GitHub API rate limit reached (60 req/hr unauthenticated). Try again shortly.',
    );
  }
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status})`);
  }
  return res.json();
}

export async function fetchGitHubProfile(username) {
  const clean = username.trim();
  if (!clean) throw new Error('Please enter a GitHub username.');

  const [profile, repos] = await Promise.all([
    fetchJson(`${BASE_URL}/users/${encodeURIComponent(clean)}`),
    fetchJson(
      `${BASE_URL}/users/${encodeURIComponent(clean)}/repos?sort=stars&per_page=6`,
    ),
  ]);

  return { profile, repos };
}

export async function fetchGitHubRepo(fullName) {
  const clean = fullName.trim();
  if (!clean.includes('/')) {
    throw new Error('Use owner/repo format (e.g., facebook/react).');
  }
  return fetchJson(`${BASE_URL}/repos/${clean}`);
}
