# FixFlow — Assignment 4

FixFlow is a role-aware campus maintenance app with a React frontend, a NestJS REST API, and PostgreSQL persistence. The backend is based on Assignment 3 and uses its TypeORM entities, migrations, JWT authentication, role rules, and transaction-safe request workflows.

## What you can do

- Sign in or create a requester account.
- Create, search, update, and track service requests.
- Assign requests to category-qualified technicians (dispatcher).
- Start work, record a resolution, and track status history (technician).
- Confirm a resolution, reopen an issue, or leave feedback (requester).
- Review service totals and technician workload (dispatcher).

## Requirements

- Node.js 20 or newer
- PostgreSQL 14 or newer (the supplied `HamiDb` Docker container can be used)

## Database setup

The local `backend/.env` is ignored by git. It uses the connection settings already supplied for Assignment 3, pointed at a separate database named `fixflow_a4`, so Assignment 3 data remains untouched.

Create the database once if it does not exist. From PowerShell with Docker available:

```powershell
docker exec HamiDb psql -U postgres -d postgres -c "CREATE DATABASE fixflow_a4;"
```

If PostgreSQL reports that the database already exists, continue. To configure a fresh environment, copy `backend/.env.example` to `backend/.env` and set `DATABASE_URL`, `DB_NAME`, and `JWT_SECRET` for your PostgreSQL instance.

## Run locally

Open two terminals from this directory.

**Terminal 1 — backend and database schema:**

```powershell
cd backend
npm install
npm run migration:run
npm run db:check
npm run start:dev
```

The API listens on `http://localhost:3000`. On first startup, it seeds a small set of demonstration users, service categories, and requests when the database is empty.

**Terminal 2 — React frontend:**

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. To use another API origin, define `VITE_API_URL` (for example `http://localhost:3000/api`) before starting Vite. Add the matching frontend origin to `FRONTEND_ORIGIN` in the backend environment if the port changes.

## Demo sign-in

The seeded accounts share the demo password `Password1`:

| Role | Email |
| --- | --- |
| Requester | `242211@students.au.edu.pk` |
| Requester | `sara@university.edu` |
| Technician | `ali@university.edu` |
| Technician | `usman@university.edu` |
| Dispatcher | `dispatcher@university.edu` |

New accounts created from the frontend are requesters. Dispatcher/technician roles are available through the seeded demo accounts.

## Checks

```powershell
cd backend
npm run build
npm run test:swap
npm run test:e2e
```

```powershell
cd frontend
npm run build
```
