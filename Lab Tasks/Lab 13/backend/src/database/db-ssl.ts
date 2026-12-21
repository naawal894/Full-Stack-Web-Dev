export function resolvePostgresSsl(
  databaseUrl?: string,
): boolean | { rejectUnauthorized: boolean } {
  const explicit = process.env.DATABASE_SSL?.toLowerCase();
  if (explicit === 'true' || explicit === '1') {
    return { rejectUnauthorized: false };
  }
  if (explicit === 'false' || explicit === '0') {
    return false;
  }

  const url = databaseUrl || process.env.DATABASE_URL || '';
  if (url.includes('render.com') || url.includes('sslmode=require')) {
    return { rejectUnauthorized: false };
  }

  return false;
}
